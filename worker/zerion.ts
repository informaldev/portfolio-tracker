// Talking to the Zerion API (SPEC.md section 8).
// Details checked against developers.zerion.io AND real answers (December 2026):
// - Login: HTTP "Basic" auth. Username = the API key, password = empty.
// - Balances: GET /v1/{ecosystem}/wallets/{address}/positions/
//   (ecosystem = "evm" or "solana"). Not paginated: one call returns every token.
// - Chain names: GET /v1/chains/
//
// PRIVACY: wallet addresses go into Zerion's web address, so nothing in this
// file ever logs a URL or puts an address into an error message.
import type { ApiToken, Currency, WalletType } from "../src/types.ts";

const ZERION_API = "https://api.zerion.io/v1";

/** A problem from Zerion. `kind` lets the route decide what to tell the page. */
export class ZerionError extends Error {
  readonly kind: "bad-key" | "daily-limit" | "too-many" | "preparing" | "unreadable" | "unavailable";
  constructor(kind: ZerionError["kind"], status: number) {
    super(`Zerion request failed (${kind}, HTTP ${status})`); // no address, no URL
    this.name = "ZerionError";
    this.kind = kind;
  }
}

const MAX_RETRIES = 2;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** True when Zerion's daily or monthly allowance is used up (waiting won't help). */
function quotaUsedUp(res: Response): boolean {
  return res.headers.get("RateLimit-Org-Day-Remaining") === "0" || res.headers.get("RateLimit-Org-Month-Remaining") === "0";
}

/** GET something from Zerion and return the JSON, or throw a ZerionError. */
async function zerionGet(path: string, apiKey: string): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(ZERION_API + path, {
      headers: {
        // "Basic" auth = base64 of "key:" (key as username, empty password)
        Authorization: `Basic ${btoa(`${apiKey}:`)}`,
        accept: "application/json",
      },
    });
    if (res.ok) return res.json();

    // "Too many requests" but quota left: the per-second limit (3 a second on
    // the free plan). Wait as long as Zerion says (max 3 s), then try again.
    if (res.status === 429 && !quotaUsedUp(res) && attempt < MAX_RETRIES) {
      const waitSeconds = Number(res.headers.get("RateLimit-Org-Second-Reset")) || 1;
      await sleep(Math.min(waitSeconds, 3) * 1000);
      continue;
    }
    throw errorFor(res);
  }
}

/** Work out what kind of problem it was. We read only the status and the
 *  rate-limit headers: Zerion's error text can include the address. */
function errorFor(res: Response): ZerionError {
  const status = res.status;
  if (status === 401) return new ZerionError("bad-key", status);
  if (status === 429) return new ZerionError(quotaUsedUp(res) ? "daily-limit" : "too-many", status);
  if (status === 503) return new ZerionError("preparing", status);
  if (status === 400 || status === 422) return new ZerionError("unreadable", status);
  return new ZerionError("unavailable", status);
}

// ---------------------------------------------------------------------------
// Chain names: Zerion uses ids like "binance-smart-chain"; the page wants
// "BNB Chain". We fetch the list once and keep it in memory for a day.
// ---------------------------------------------------------------------------
type ChainsResponse = { data: { id: string; attributes: { name: string } }[] };

let savedChainNames: Record<string, string> | null = null;
let savedAt = 0;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export async function getChainNames(apiKey: string): Promise<Record<string, string>> {
  if (savedChainNames && Date.now() - savedAt < ONE_DAY_MS) return savedChainNames;
  try {
    const json = (await zerionGet("/chains/", apiKey)) as ChainsResponse;
    savedChainNames = Object.fromEntries(json.data.map((c) => [c.id, c.attributes.name]));
    savedAt = Date.now();
    return savedChainNames;
  } catch (err) {
    // A bad key or used-up quota will fail the wallet calls too, so pass those on.
    if (err instanceof ZerionError && (err.kind === "bad-key" || err.kind === "daily-limit")) throw err;
    return savedChainNames ?? {}; // otherwise, carry on with tidied-up ids
  }
}

/** "arbitrum" → "Arbitrum", "zksync-era" → "Zksync Era" (only used if Zerion has no name). */
function tidyChainId(id: string): string {
  return id
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// ---------------------------------------------------------------------------
// Wallet positions → our TokenPosition shape
// ---------------------------------------------------------------------------

// Just the parts of Zerion's answer we use (it sends lots more).
type ZerionPosition = {
  attributes: {
    quantity: { float: number };
    value: number | null; // null when Zerion has no reliable price
    price: number | null;
    changes: { percent_1d: number | null } | null;
    fungible_info: { name: string; symbol: string };
    flags: { displayable: boolean; is_trash?: boolean };
  };
  relationships: {
    chain: { data: { id: string } };
    // The token's Zerion id. (The docs also list fungible_info.id, but real
    // answers don't include it: checked December 2026.)
    fungible?: { data?: { id?: string } };
  };
  id: string; // the position's own id, unique within the answer
};
type PositionsResponse = { data: ZerionPosition[] };

/** All the tokens one wallet holds, in our ApiToken shape, biggest value first. */
export async function getWalletTokens(
  address: string,
  type: WalletType,
  currency: Currency,
  apiKey: string,
  chainNames: Record<string, string>, // from getChainNames()
): Promise<ApiToken[]> {
  const params = new URLSearchParams({
    "filter[positions]": "only_simple", // tokens held directly: no DeFi
    "filter[trash]": "only_non_trash", // Zerion's spam filter
    currency,
    sort: "value",
  });
  const path = `/${type}/wallets/${encodeURIComponent(address)}/positions/?${params}`;

  const json = (await zerionGet(path, apiKey)) as PositionsResponse;

  // One row per token per chain. Zerion can list the same token twice, e.g. on
  // Solana: the SOL in the wallet, plus SOL "locked" as rent for its token
  // accounts. Both belong to the wallet, so we add them together.
  const rows = new Map<string, ApiToken>();
  for (const p of json.data) {
    const a = p.attributes;
    // Zerion marks some tokens "not displayable" (left out of its own totals),
    // e.g. receipt tokens for DeFi deposits. We leave them out too.
    if (!a.flags.displayable || a.flags.is_trash) continue;

    const chainId = p.relationships.chain.data.id;
    const tokenId = p.relationships.fungible?.data?.id;
    // No token id? Use the position's own id, so it's never merged with another.
    const key = tokenId ? `${chainId}:${tokenId}` : `position:${p.id}`;
    const existing = rows.get(key);
    if (existing) {
      existing.balance += a.quantity.float;
      existing.value += a.value ?? 0;
      continue;
    }
    rows.set(key, {
      // Same id on every chain, so the page can merge e.g. USDC on Base + Arbitrum.
      // No id? Use the position's own id, so the page never merges it either.
      tokenId: tokenId ?? `position:${p.id}`,
      symbol: a.fungible_info.symbol,
      name: a.fungible_info.name,
      chain: chainNames[chainId] ?? tidyChainId(chainId),
      price: a.price ?? 0, // 0 = no price (step 7 treats these as likely spam)
      balance: a.quantity.float,
      value: a.value ?? 0,
      // Already a percent: -2.47 means -2.47% (checked against real data).
      change24h: a.changes?.percent_1d ?? 0,
    });
  }
  return [...rows.values()].sort((x, y) => y.value - x.value);
}
