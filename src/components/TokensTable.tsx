// The tokens table, sorted by value (biggest first).
// The same token on several chains (or in several wallets) shows as ONE row;
// if it's on more than one chain, a ▸ button expands it to one row per chain
// (SPEC.md F2). Tokens are matched by Zerion's token id, not by symbol, so a
// scam token called "ETH" never merges with real ETH.
import { Fragment, useState } from "react";
import type { Currency, TokenPosition } from "../types";
import { groupTokens, type ChainRow } from "../lib/tokens";
import { formatBalance, formatMoney, formatPercent, formatPrice } from "../lib/format";
import { Skeleton } from "./Skeleton";

// A colour per token symbol for the little icon circle (real logos come later).
const TOKEN_COLOURS: Record<string, string> = {
  ETH: "#4d6bd8",
  SOL: "#00a05a",
  USDC: "#2775ca",
  ARB: "#2d6ad1",
  JUP: "#7a8a00",
  OP: "#e6261f",
  POL: "#7b3fe4",
};

type Props = {
  tokens: TokenPosition[];
  currency: Currency;
  loading: boolean; // nothing loaded yet: show placeholder rows
};

export function TokensTable({ tokens, currency, loading }: Props) {
  const groups = groupTokens(tokens);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  function toggle(tokenId: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(tokenId)) next.delete(tokenId);
      else next.add(tokenId);
      return next;
    });
  }

  return (
    <section>
      <div className="flex items-baseline justify-between pb-2">
        <h2 className="font-bold">Tokens</h2>
        <span className="text-sm text-neutral-500 dark:text-neutral-400">
          {loading ? "Loading…" : `${groups.length} ${groups.length === 1 ? "holding" : "holdings"} · sorted by value`}
        </span>
      </div>

      {/* overflow-x-auto: if the table is ever too wide, it scrolls inside its box instead of the whole page */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm sm:text-[15px]">
          <thead>
            <tr className="border-b border-neutral-200 text-right text-xs font-semibold text-neutral-500 sm:text-sm dark:border-neutral-800 dark:text-neutral-400">
              <th className="py-2 pr-2 text-left font-semibold">Token</th>
              {/* Price and Balance columns are hidden on phones to keep everything on screen.
                  On phones, the price shows in small text under the value instead. */}
              <th className="hidden px-2 py-2 font-semibold sm:table-cell">Price</th>
              <th className="hidden px-2 py-2 font-semibold sm:table-cell">Balance</th>
              <th className="px-2 py-2 font-semibold">Value</th>
              <th className="py-2 pl-2 font-semibold">24h</th>
            </tr>
          </thead>
          <tbody>
            {loading && [0, 1, 2, 3, 4].map((i) => <PlaceholderRow key={i} />)}
            {!loading && groups.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-neutral-500 dark:text-neutral-400">
                  No tokens in this wallet.
                </td>
              </tr>
            )}
            {!loading &&
              groups.map((g) => {
                const multiChain = g.chains.length > 1;
                const isOpen = expanded.has(g.tokenId);
                return (
                  <Fragment key={g.tokenId}>
                    <tr className="border-b border-neutral-200 text-right tabular-nums dark:border-neutral-800">
                      <td className="py-2.5 pr-2 text-left">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold text-white"
                            style={{ background: TOKEN_COLOURS[g.symbol] ?? "#737373" }}
                            aria-hidden="true"
                          >
                            {g.symbol[0]}
                          </span>
                          <span className="min-w-0">
                            {/* Long names (often scam airdrops) are cut short with "…" so they can't push the table off a phone screen */}
                            <span className="block max-w-[7rem] truncate font-semibold sm:max-w-[14rem]" title={g.name}>
                              {g.symbol}
                            </span>
                            {multiChain ? (
                              <button
                                type="button"
                                onClick={() => toggle(g.tokenId)}
                                aria-expanded={isOpen}
                                aria-label={`${isOpen ? "Hide" : "Show"} ${g.symbol} on each chain`}
                                className="flex items-center gap-1 text-xs font-medium text-accent hover:underline sm:text-sm"
                              >
                                <svg
                                  viewBox="0 0 20 20"
                                  className={"h-3.5 w-3.5 transition-transform " + (isOpen ? "rotate-90" : "")}
                                  fill="currentColor"
                                  aria-hidden="true"
                                >
                                  <path d="M7.2 4.2a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 1 1-1.4-1.4L11.5 10 7.2 5.6a1 1 0 0 1 0-1.4Z" />
                                </svg>
                                {g.chains.length} chains
                              </button>
                            ) : (
                              <span className="block max-w-[7rem] truncate text-xs text-neutral-500 sm:max-w-[14rem] sm:text-sm dark:text-neutral-400">
                                {g.chain}
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <Numbers row={g} currency={currency} strong />
                    </tr>

                    {/* One smaller row per chain, when expanded */}
                    {multiChain &&
                      isOpen &&
                      g.chains.map((c) => (
                        <tr
                          key={c.chain}
                          className="border-b border-neutral-100 bg-neutral-50 text-right text-[13px] tabular-nums dark:border-neutral-800/60 dark:bg-neutral-900/60"
                        >
                          <td className="py-2 pr-2 pl-[2.6rem] text-left text-neutral-600 dark:text-neutral-300">
                            <span className="block max-w-[6rem] truncate sm:max-w-[14rem]">{c.chain}</span>
                          </td>
                          <Numbers row={c} currency={currency} />
                        </tr>
                      ))}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** The price, balance, value and 24h cells (shared by token rows and chain rows). */
function Numbers({ row, currency, strong = false }: { row: ChainRow; currency: Currency; strong?: boolean }) {
  return (
    <>
      <td className="hidden px-2 py-2.5 whitespace-nowrap sm:table-cell">{formatPrice(row.price, currency)}</td>
      <td className="hidden px-2 py-2.5 whitespace-nowrap sm:table-cell">{formatBalance(row.balance)}</td>
      <td className="px-2 py-2.5 whitespace-nowrap">
        <span className={"block " + (strong ? "font-semibold" : "")}>{formatMoney(row.value, currency)}</span>
        <span className="block text-xs text-neutral-500 sm:hidden dark:text-neutral-400">@ {formatPrice(row.price, currency)}</span>
      </td>
      <td
        className={
          "py-2.5 pl-2 whitespace-nowrap " + (row.change24h > 0 ? "text-gain" : row.change24h < 0 ? "text-loss" : "text-neutral-500")
        }
      >
        {formatPercent(row.change24h, 1)}
      </td>
    </>
  );
}

/** A grey placeholder row while tokens load. */
function PlaceholderRow() {
  return (
    <tr className="border-b border-neutral-200 dark:border-neutral-800">
      <td className="py-2.5 pr-2">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-8 w-8 rounded-full" />
          <span className="space-y-1.5">
            <Skeleton className="block h-3.5 w-12" />
            <Skeleton className="block h-3 w-16" />
          </span>
        </div>
      </td>
      <td className="hidden px-2 text-right sm:table-cell">
        <Skeleton className="h-3.5 w-16" />
      </td>
      <td className="hidden px-2 text-right sm:table-cell">
        <Skeleton className="h-3.5 w-14" />
      </td>
      <td className="px-2 text-right">
        <Skeleton className="h-3.5 w-20" />
      </td>
      <td className="pl-2 text-right">
        <Skeleton className="h-3.5 w-10" />
      </td>
    </tr>
  );
}
