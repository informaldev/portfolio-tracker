// Caching Zerion's answers (SPEC.md F7), using Cloudflare's Workers Cache API.
//
// - One cached answer per wallet address and currency, kept for 5 minutes.
//   If two people track the same address, they share it.
// - The Cache API files answers under a web address, so we make one up
//   (it's never actually visited). It holds the address, so it's never logged.
// - Each cached answer is stored in one Cloudflare data centre (the one
//   nearest the visitor), not worldwide. That's fine for a few users.
import type { ApiToken, Currency, WalletType } from "../src/types.ts";
import { addressKey } from "../src/lib/addresses.ts";

export const CACHE_SECONDS = 5 * 60;

// Bump this when the ApiToken shape changes, so old cached answers are ignored.
const VERSION = "v2";

export type CachedWallet = { tokens: ApiToken[]; updatedAt: number };

function cacheKey(address: string, type: WalletType, currency: Currency): Request {
  const url = `https://cache.portfolio-tracker.internal/${VERSION}/positions/${type}/${addressKey(address, type)}?currency=${currency}`;
  return new Request(url);
}

/** Cloudflare's shared cache, or null where there isn't one (e.g. in tests). */
function getCache(): Cache | null {
  return typeof caches === "undefined" ? null : caches.default;
}

/** A cached answer for this wallet, or null if there isn't one (or it's expired). */
export async function readCache(address: string, type: WalletType, currency: Currency): Promise<CachedWallet | null> {
  const cache = getCache();
  if (!cache) return null;
  try {
    const hit = await cache.match(cacheKey(address, type, currency));
    return hit ? ((await hit.json()) as CachedWallet) : null;
  } catch {
    return null; // a broken cache entry just means asking Zerion again
  }
}

/** Keep this wallet's answer for 5 minutes. */
export async function writeCache(address: string, type: WalletType, currency: Currency, data: CachedWallet): Promise<void> {
  const cache = getCache();
  if (!cache) return;
  const response = new Response(JSON.stringify(data), {
    headers: { "content-type": "application/json", "cache-control": `max-age=${CACHE_SECONDS}` },
  });
  try {
    await cache.put(cacheKey(address, type, currency), response);
  } catch {
    // Not being able to cache isn't worth failing the request over.
  }
}
