// The big total at the top, with the 24-hour change underneath.
import type { Currency } from "../types";
import { formatMoney, formatMoneyChange, formatPercent } from "../lib/format";
import { Skeleton } from "./Skeleton";

type Props = {
  viewName: string; // "all wallets" or a wallet's label
  total: number;
  change24h: number; // in dollars
  change24hPercent: number;
  currency: Currency;
  loading: boolean; // nothing loaded yet: show grey placeholders
};

export function TotalValue({ viewName, total, change24h, change24hPercent, currency, loading }: Props) {
  const up = change24h >= 0;
  if (loading) {
    return (
      <div>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Total value · {viewName}</p>
        <Skeleton className="mt-2 block h-10 w-56 sm:h-12 sm:w-72" />
        <Skeleton className="mt-2 block h-4 w-36" />
      </div>
    );
  }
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
