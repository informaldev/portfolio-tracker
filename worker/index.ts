// The API (SPEC.md section 6). Every route lives under /api/.
//
// PRIVACY RULES (SPEC.md section 9):
// - The Zerion key is read from the ZERION_API_KEY secret and never sent to the browser.
// - Wallet addresses are never logged and never stored.
import { Hono } from "hono";
import type { Currency, PortfolioResponse, WalletResult, WalletType } from "../src/types.ts";
import { addressKey, detectWalletType } from "../src/lib/addresses.ts";
import { ZerionError, getChainNames, getWalletTokens } from "./zerion.ts";
import { readCache, writeCache } from "./cache.ts";

// The Worker's settings. ZERION_API_KEY is a *secret*: locally it comes from
// .dev.vars (never committed); on Cloudflare from `wrangler secret put`.
type Bindings = Env & { ZERION_API_KEY?: string };

const MAX_ADDRESSES = 10;
const CURRENCIES: Currency[] = ["usd", "aud"];
// Refresh button: only skip a cached answer once it's at least this old,
// so pressing Refresh again and again can't use up the Zerion quota.
const REFRESH_AFTER_MS = 60 * 1000;

const app = new Hono<{ Bindings: Bindings }>();

app.get("/api/health", (c) => c.json({ ok: true }));

// ---------------------------------------------------------------------------
// POST /api/portfolio
//   body: { addresses: string[], currency: "usd" | "aud", refresh?: boolean }
// Returns each wallet's tokens (see PortfolioResponse in src/types.ts).
// Answers are cached for 5 minutes per address (worker/cache.ts).
// ---------------------------------------------------------------------------
app.post("/api/portfolio", async (c) => {
  // 1. Check the request before spending any Zerion calls on it.
  const body = await c.req.json().catch(() => null);
  const checked = checkPortfolioRequest(body);
  if ("error" in checked) return c.json({ error: checked.error }, 400);
  const { wallets, currency, refresh } = checked;

  const apiKey = c.env.ZERION_API_KEY;
  if (!apiKey) {
    return c.json({ error: "The server doesn't have a Zerion API key yet. See README.md to add one." }, 500);
  }

  try {
    // 2. For each wallet: use the cached answer if there's a fresh one,
    //    otherwise ask Zerion. Zerion is asked ONE WALLET AFTER ANOTHER: the free
    //    plan allows only 3 requests a second, so 10 at once gets refused.
    let chainNames: Record<string, string> | null = null; // only fetched if needed
    const results: WalletResult[] = [];
    for (const { address, type } of wallets) {
      try {
        const cached = await readCache(address, type, currency);
        const tooOldForRefresh = cached && Date.now() - cached.updatedAt > REFRESH_AFTER_MS;
        if (cached && !(refresh && tooOldForRefresh)) {
          results.push({ address, ...cached });
          continue;
        }
        chainNames ??= await getChainNames(apiKey);
        const fresh = { tokens: await getWalletTokens(address, type, currency, apiKey, chainNames), updatedAt: Date.now() };
        await writeCache(address, type, currency, fresh);
        results.push({ address, ...fresh });
      } catch (err) {
        // A bad key or a used-up quota affects every wallet: stop the whole request.
        if (err instanceof ZerionError && (err.kind === "bad-key" || err.kind === "daily-limit")) throw err;
        // Anything else only affects this wallet: report it and carry on with the rest.
        results.push({ address, error: walletErrorMessage(err) });
      }
    }
    const response: PortfolioResponse = { currency, wallets: results };
    return c.json(response);
  } catch (err) {
    if (err instanceof ZerionError && err.kind === "daily-limit") {
      return c.json({ error: "The tracker has hit its daily data limit. Try again later." }, 429);
    }
    if (err instanceof ZerionError && err.kind === "bad-key") {
      console.error("Zerion rejected the API key (HTTP 401)"); // the key itself is never logged
      return c.json({ error: "The server's Zerion API key isn't working. Check it in the server settings." }, 502);
    }
    throw err; // falls through to onError below
  }
});

/** Plain-English message for one wallet that Zerion couldn't read. */
function walletErrorMessage(err: unknown): string {
  if (err instanceof ZerionError) {
    if (err.kind === "too-many") return "Too many requests — try again in a minute.";
    if (err.kind === "preparing") return "Zerion is still loading this wallet. Try again in a minute.";
    if (err.kind === "unreadable") return "Zerion couldn't read this wallet.";
  }
  return "Couldn't reach Zerion for this wallet. Try again.";
}

type CheckedRequest =
  | { wallets: { address: string; type: WalletType }[]; currency: Currency; refresh: boolean }
  | { error: string };

/**
 * The server-side checks from SPEC.md section 6. The page already checks
 * addresses, but anyone can call the API directly, so we check again here.
 * Error messages give the address's position ("address 3"), not the address.
 */
function checkPortfolioRequest(body: unknown): CheckedRequest {
  if (typeof body !== "object" || body === null) {
    return { error: "Send JSON like { addresses: [...], currency: \"usd\" }." };
  }
  const { addresses, currency, refresh } = body as { addresses?: unknown; currency?: unknown; refresh?: unknown };

  if (!CURRENCIES.includes(currency as Currency)) {
    return { error: 'currency must be "usd" or "aud".' };
  }
  if (!Array.isArray(addresses) || addresses.length === 0) {
    return { error: "Send at least one wallet address." };
  }
  if (addresses.length > MAX_ADDRESSES) {
    return { error: `Too many addresses: the limit is ${MAX_ADDRESSES}.` };
  }

  const wallets: { address: string; type: WalletType }[] = [];
  const seen = new Set<string>();
  for (const [i, address] of addresses.entries()) {
    const type = typeof address === "string" ? detectWalletType(address) : null;
    if (!type) return { error: `Address ${i + 1} isn't a valid EVM or Solana address.` };
    const key = `${type}:${addressKey(address, type)}`;
    if (seen.has(key)) return { error: `Address ${i + 1} is a duplicate.` };
    seen.add(key);
    wallets.push({ address, type });
  }
  return { wallets, currency: currency as Currency, refresh: refresh === true };
}

app.notFound((c) => c.json({ error: "Not found" }, 404));

app.onError((err, c) => {
  // Log only the kind of error, never its details: they could contain an address.
  console.error("Unexpected error:", err instanceof Error ? err.name : "unknown");
  return c.json({ error: "Something went wrong" }, 500);
});

export default app;
