// Real balances for the saved wallets, from our server's /api/portfolio
// (which asks Zerion, and caches answers for 5 minutes per address).
//
// - Fetches again whenever the wallet ADDRESSES or the currency change.
//   (Renaming a wallet doesn't change its address, so it doesn't refetch.)
// - Sample wallets ("sample-…") aren't sent: they keep their made-up balances.
// - While a new request runs, the previous numbers stay on screen.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Currency, PortfolioResponse, TokenPosition, Wallet, WalletResult, WalletType } from "../types";
import { addressKey, detectWalletType } from "../lib/addresses";
import { isSampleWallet } from "../sampleData";

export type PortfolioError = {
  message: string;
  dailyLimit: boolean; // true = Zerion's daily allowance is used up (Retry won't help yet)
};

export type Portfolio = {
  tokens: TokenPosition[]; // real tokens for the real wallets, tagged with walletId
  walletErrors: Record<string, string>; // walletId → why that one wallet couldn't load
  loadingWalletIds: Set<string>; // real wallets we're still waiting for (nothing to show yet)
  unavailableWalletIds: Set<string>; // real wallets with no numbers at all (the request failed)
  updatedAt: number | null; // oldest "as at" time of the numbers on screen
  fetching: boolean; // a request is running
  error: PortfolioError | null; // the whole request failed
  hasRealWallets: boolean;
  refresh: () => void; // Refresh button and Retry button
};

/** A key that identifies a wallet's address, ignoring EVM capital letters. */
const keyOf = (address: string, type: WalletType) => `${type}:${addressKey(address, type)}`;

export function usePortfolio(wallets: Wallet[], currency: Currency): Portfolio {
  const realWallets = useMemo(() => wallets.filter((w) => !isSampleWallet(w.id)), [wallets]);

  // Which addresses to ask about, as one string, so the effect below only re-runs
  // when the addresses really change (not when a label changes).
  const addresses = useMemo(() => realWallets.map((w) => w.address), [realWallets]);
  const requestKey = JSON.stringify([currency, addresses]);

  // Results by address key, plus the currency they're in.
  const [results, setResults] = useState<{ currency: Currency; byKey: Record<string, WalletResult> }>({
    currency,
    byKey: {},
  });
  // Bumped by refresh(): a new number makes the effect run again.
  const [refreshCount, setRefreshCount] = useState(0);
  // Every request has an id. "Fetching" = the latest request hasn't finished yet.
  const requestId = `${requestKey}#${refreshCount}`;
  const [finished, setFinished] = useState<{ id: string; error: PortfolioError | null }>({ id: "", error: null });
  const fetching = finished.id !== requestId;
  const error = fetching ? null : finished.error;
  // True only for the request that Refresh/Retry starts: that one asks the
  // server to skip cached answers older than a minute.
  const skipCache = useRef(false);

  useEffect(() => {
    const [reqCurrency, reqAddresses] = JSON.parse(requestKey) as [Currency, string[]];
    if (reqAddresses.length === 0) return;

    // If the addresses change while this request is running, cancel it:
    // its answer would be for the old list.
    const controller = new AbortController();
    const refresh = skipCache.current;
    skipCache.current = false;
    const id = `${requestKey}#${refreshCount}`;

    (async () => {
      try {
        const res = await fetch("/api/portfolio", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ addresses: reqAddresses, currency: reqCurrency, refresh }),
          signal: controller.signal,
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          const message = typeof body?.error === "string" ? body.error : "Something went wrong loading your balances.";
          setFinished({ id, error: { message, dailyLimit: res.status === 429 } });
          return;
        }
        const data = body as PortfolioResponse;
        const byKey: Record<string, WalletResult> = {};
        for (const result of data.wallets) {
          const type = detectWalletType(result.address);
          if (type) byKey[keyOf(result.address, type)] = result;
        }
        setResults({ currency: data.currency, byKey });
        setFinished({ id, error: null });
      } catch {
        if (controller.signal.aborted) return; // cancelled on purpose: not an error
        const error = { message: "Couldn't reach the server. Check your internet connection.", dailyLimit: false };
        setFinished({ id, error });
      }
    })();

    return () => controller.abort();
  }, [requestKey, refreshCount]);

  const refresh = useCallback(() => {
    skipCache.current = true;
    setRefreshCount((n) => n + 1);
  }, []);

  // Join the results back onto the CURRENT wallets (by address), so renames
  // and removals show straight away without fetching again.
  return useMemo(() => {
    const tokens: TokenPosition[] = [];
    const walletErrors: Record<string, string> = {};
    const loadingWalletIds = new Set<string>();
    const unavailableWalletIds = new Set<string>();
    let updatedAt: number | null = null;
    const sameCurrency = results.currency === currency;

    for (const w of realWallets) {
      const result = sameCurrency ? results.byKey[keyOf(w.address, w.type)] : undefined;
      if (!result) {
        if (fetching) loadingWalletIds.add(w.id);
        else unavailableWalletIds.add(w.id);
        continue;
      }
      if ("error" in result) {
        walletErrors[w.id] = result.error;
        unavailableWalletIds.add(w.id);
        continue;
      }
      for (const t of result.tokens) tokens.push({ ...t, walletId: w.id });
      updatedAt = updatedAt === null ? result.updatedAt : Math.min(updatedAt, result.updatedAt);
    }

    return {
      tokens,
      walletErrors,
      loadingWalletIds,
      unavailableWalletIds,
      updatedAt,
      fetching: fetching && realWallets.length > 0,
      error: realWallets.length > 0 ? error : null,
      hasRealWallets: realWallets.length > 0,
      refresh,
    };
  }, [realWallets, results, currency, fetching, error, refresh]);
}
