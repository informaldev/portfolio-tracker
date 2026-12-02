// The tokens table, sorted by value (biggest first).
import type { Currency, TokenPosition } from "../types";
import { formatBalance, formatMoney, formatPercent, formatPrice } from "../lib/format";

// A colour per token symbol for the little icon circle (real logos come from Zerion later).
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
};

export function TokensTable({ tokens, currency }: Props) {
  const sorted = [...tokens].sort((a, b) => b.value - a.value);

  return (
    <section>
      <div className="flex items-baseline justify-between pb-2">
        <h2 className="font-bold">Tokens</h2>
        <span className="text-sm text-neutral-500 dark:text-neutral-400">{sorted.length} holdings · sorted by value</span>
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
            {sorted.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-neutral-500 dark:text-neutral-400">
                  No balances to show yet. Real balances arrive once we connect Zerion.
                </td>
              </tr>
            )}
            {sorted.map((t) => (
              <tr key={`${t.walletId}-${t.chain}-${t.symbol}`} className="border-b border-neutral-200 text-right tabular-nums dark:border-neutral-800">
                <td className="py-2.5 pr-2 text-left">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold text-white"
                      style={{ background: TOKEN_COLOURS[t.symbol] ?? "#737373" }}
                      aria-hidden="true"
                    >
                      {t.symbol[0]}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold">{t.symbol}</span>
                      <span className="block text-xs text-neutral-500 sm:text-sm dark:text-neutral-400">{t.chain}</span>
                    </span>
                  </div>
                </td>
                <td className="hidden px-2 py-2.5 whitespace-nowrap sm:table-cell">{formatPrice(t.price, currency)}</td>
                <td className="hidden px-2 py-2.5 whitespace-nowrap sm:table-cell">{formatBalance(t.balance)}</td>
                <td className="px-2 py-2.5 whitespace-nowrap">
                  <span className="block font-semibold">{formatMoney(t.value, currency)}</span>
                  <span className="block text-xs text-neutral-500 sm:hidden dark:text-neutral-400">
                    @ {formatPrice(t.price, currency)}
                  </span>
                </td>
                <td
                  className={
                    "py-2.5 pl-2 whitespace-nowrap " +
                    (t.change24h > 0 ? "text-gain" : t.change24h < 0 ? "text-loss" : "text-neutral-500")
                  }
                >
                  {formatPercent(t.change24h, 1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
