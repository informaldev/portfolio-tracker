// "By chain": one horizontal bar per chain, longest = most value.
import type { Currency } from "../types";
import { formatCompact } from "../lib/format";
import { Skeleton } from "./Skeleton";

type Props = {
  valueByChain: { chain: string; value: number }[]; // already sorted, biggest first
  currency: Currency;
  loading: boolean;
};

export function ChainsPanel({ valueByChain, currency, loading }: Props) {
  const biggest = valueByChain[0]?.value || 1;
  return (
    <section className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      <div className="flex items-baseline justify-between pb-2">
        <h2 className="font-bold">By chain</h2>
        <span className="text-sm text-neutral-500 dark:text-neutral-400">
          {loading ? "Loading…" : `${valueByChain.length} ${valueByChain.length === 1 ? "chain" : "chains"}`}
        </span>
      </div>
      {loading && (
        <div className="space-y-3 py-1">
          {[90, 60, 35].map((w) => (
            <div key={w} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-3">
              <Skeleton className="h-3.5 w-16" />
              <Skeleton className="h-2.5" />
              <Skeleton className="h-3.5 w-12" />
            </div>
          ))}
        </div>
      )}
      {!loading && valueByChain.length === 0 && (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">No balances yet.</p>
      )}
      <ul className="space-y-2">
        {valueByChain.map(({ chain, value }) => (
          <li key={chain} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
            <span className="truncate">{chain}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
              {/* Bar width = this chain's value as a % of the biggest chain */}
              <span className="block h-full rounded-full bg-accent" style={{ width: `${(value / biggest) * 100}%` }} />
            </span>
            <span className="tabular-nums whitespace-nowrap">{formatCompact(value, currency)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
