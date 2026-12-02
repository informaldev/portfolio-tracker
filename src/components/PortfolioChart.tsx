// The value-over-time chart, with period buttons and a hover tooltip.
// Recharts draws the chart; we just give it the points and the styling.
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ChartPoint, Currency, Period } from "../types";
import {
  PERIOD_NAMES,
  formatChartDate,
  formatCompact,
  formatMoney,
  formatMoneyChange,
  formatPercent,
  formatTooltipDate,
} from "../lib/format";
import { Skeleton } from "./Skeleton";

const PERIODS: Period[] = ["1D", "1W", "1M", "1Y", "All"];

type Props = {
  points: ChartPoint[];
  period: Period;
  onPeriodChange: (period: Period) => void;
  currency: Currency;
  loading: boolean; // nothing loaded yet: show a grey placeholder
  note?: string; // small print under the chart
};

export function PortfolioChart({ points, period, onPeriodChange, currency, loading, note }: Props) {
  // Change over the whole period = last value − first value.
  const first = points[0]?.value ?? 0;
  const last = points[points.length - 1]?.value ?? 0;
  const change = last - first;
  const changePercent = first ? (change / first) * 100 : 0;

  // Date labels at 1/8, 3/8, 5/8 and 7/8 of the way across, so none sit
  // right at the edges (where they'd bump into the value labels on the right).
  const start = points[0]?.time ?? 0;
  const end = points[points.length - 1]?.time ?? 0;
  const dateTicks = [1, 3, 5, 7].map((k) => start + ((end - start) * k) / 8);

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        {loading ? (
          <Skeleton className="h-4 w-40" />
        ) : (
          <p className="text-sm">
            <span className={"font-semibold " + (change >= 0 ? "text-gain" : "text-loss")}>
              {formatMoneyChange(change, currency)} ({formatPercent(changePercent)})
            </span>{" "}
            <span className="text-neutral-500 dark:text-neutral-400">{PERIOD_NAMES[period]}</span>
          </p>
        )}

        {/* Period buttons. aria-pressed tells screen readers which one is selected. */}
        <div className="inline-flex gap-0.5 rounded-lg border border-neutral-200 p-0.5 dark:border-neutral-800" role="group" aria-label="Chart period">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === period}
              onClick={() => onPeriodChange(p)}
              className={
                "min-h-8 rounded-md px-3 text-sm font-semibold transition-colors " +
                (p === period
                  ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                  : "text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100")
              }
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Skeleton className="mt-3 block h-64 w-full rounded-xl sm:h-80 lg:h-96" />
      ) : (
        <>
          {/* ResponsiveContainer makes the chart fill whatever width it's given. */}
          <div className="mt-3 h-64 sm:h-80 lg:h-96">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  {/* Soft blue fill that fades out towards the bottom */}
                  <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-line)" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="var(--chart-line)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="time"
                  type="number"
                  domain={["dataMin", "dataMax"]}
                  ticks={dateTicks}
                  tickFormatter={(t: number) => formatChartDate(t, period)}
                  tick={{ fill: "var(--chart-text)", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={40}
                />
                <YAxis
                  orientation="right"
                  domain={["auto", "auto"]}
                  tickFormatter={(v: number) => formatCompact(v, currency)}
                  tick={{ fill: "var(--chart-text)", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  width={64}
                />
                <Tooltip
                  cursor={{ stroke: "var(--chart-text)", strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    const point = payload?.[0]?.payload as ChartPoint | undefined;
                    if (!active || !point) return null;
                    return (
                      <div className="rounded-md bg-neutral-900 px-2.5 py-1.5 text-sm text-white shadow dark:bg-neutral-100 dark:text-neutral-900">
                        <div className="font-semibold tabular-nums">{formatMoney(point.value, currency)}</div>
                        <div className="opacity-75">{formatTooltipDate(point.time, period)}</div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="var(--chart-line)"
                  strokeWidth={2.5}
                  fill="url(#chartFill)"
                  activeDot={{ r: 5, fill: "var(--chart-line)", stroke: "var(--chart-bg)", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
      {note && <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">{note}</p>}
    </section>
  );
}
