// Small helpers that turn numbers into nicely formatted text.
import type { Currency, Period } from "../types";

const PREFIX: Record<Currency, string> = { usd: "US$", aud: "A$" };

/** 48213.4 → "US$48,213.40" (always labelled, per CLAUDE.md) */
export function formatMoney(value: number, currency: Currency, decimals = 2): string {
  const sign = value < 0 ? "−" : "";
  const digits = Math.abs(value).toLocaleString("en-AU", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${PREFIX[currency]}${digits}`;
}

/** Prices: more decimals for cheap tokens, e.g. "US$0.730" vs "US$3,540.20" */
export function formatPrice(value: number, currency: Currency): string {
  return formatMoney(value, currency, value < 10 ? 3 : 2);
}

/** 48213 → "US$48.2k" — short form for chart axes and bars */
export function formatCompact(value: number, currency: Currency): string {
  if (Math.abs(value) >= 1000) {
    const k = value / 1000;
    return `${PREFIX[currency]}${k.toFixed(Math.abs(k) >= 100 ? 0 : 1)}k`;
  }
  // Small amounts keep their cents, so chart labels like US$21.50 and US$22.00
  // don't both round to "US$22".
  return formatMoney(value, currency, Math.abs(value) < 100 ? 2 : 0);
}

/** Money change with a + or − sign, e.g. "+US$1,204.55" */
export function formatMoneyChange(value: number, currency: Currency): string {
  return (value >= 0 ? "+" : "−") + formatMoney(Math.abs(value), currency);
}

/** 2.567 → "+2.57%", -1.9 → "−1.90%" */
export function formatPercent(value: number, decimals = 2): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toFixed(decimals)}%`;
}

/** Token balances: up to 4 decimals, no trailing zeros, e.g. "3.214", "4,000" */
export function formatBalance(value: number): string {
  if (value > 0 && value < 0.0001) return "<0.0001"; // tiny, but not zero
  return value.toLocaleString("en-AU", { maximumFractionDigits: 4 });
}

/** "0x7a3f2b81…9e21" → "0x7a3f…9e21" */
export function shortenAddress(address: string): string {
  return address.length <= 12 ? address : `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/** Chart axis labels: times for 1D, dates for longer periods */
export function formatChartDate(time: number, period: Period): string {
  const d = new Date(time);
  if (period === "1D") return d.toLocaleTimeString("en-AU", { hour: "numeric" });
  if (period === "1Y" || period === "All") return d.toLocaleDateString("en-AU", { month: "short", year: "2-digit" });
  return d.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}

/** Tooltip date: a bit more detail than the axis */
export function formatTooltipDate(time: number, period: Period): string {
  const d = new Date(time);
  if (period === "1D" || period === "1W") {
    return d.toLocaleString("en-AU", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  }
  return d.toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

export const PERIOD_NAMES: Record<Period, string> = {
  "1D": "past day",
  "1W": "past week",
  "1M": "past month",
  "1Y": "past year",
  All: "all time",
};

/** "2:41 pm" for today, or "1 Dec, 2:41 pm" for an earlier day (Australian style). */
export function formatUpdatedTime(ms: number): string {
  const date = new Date(ms);
  const time = new Intl.DateTimeFormat("en-AU", { hour: "numeric", minute: "2-digit" }).format(date);
  if (date.toDateString() === new Date().toDateString()) return time;
  return `${new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short" }).format(date)}, ${time}`;
}
