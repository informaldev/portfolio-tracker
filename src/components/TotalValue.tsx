// The big total at the top, with the 24-hour change underneath.
import type { Currency } from "../types";
import { formatMoney, formatMoneyChange, formatPercent } from "../lib/format";

type Props = {
  viewName: string; // "all wallets" or a wallet's label
  total: number;
  change24h: number; // in dollars
  change24hPercent: number;
  currency: Currency;
};

export function TotalValue({ viewName, total, change24h, change24hPercent, currency }: Props) {
  const up = change24h >= 0;
  return (
    <div>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">Total value · {viewName}</p>
      <p className="text-4xl font-extrabold tracking-tight whitespace-nowrap tabular-nums sm:text-5xl">
        {formatMoney(total, currency)}
      </p>
      <p className={"mt-1 font-semibold whitespace-nowrap " + (up ? "text-gain" : "text-loss")}>
        {formatMoneyChange(change24h, currency)} ({formatPercent(change24hPercent)})
        <span className="ml-1.5 font-normal text-neutral-500 dark:text-neutral-400">24h</span>
      </p>
    </div>
  );
}
