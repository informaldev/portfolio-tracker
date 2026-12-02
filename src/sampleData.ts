// MADE-UP sample data. Nothing here is real.
//   - sampleWallets → offered on the empty screen ("Explore with 3 sample wallets").
//                     Their ids start with "sample-" so the app can tag them.
//   - sampleTokens  → balances for those sample wallets only; replaced by
//                     Zerion balances via /api/portfolio in steps 5–6
//   - charts        → replaced by Zerion chart data via /api/chart in step 8
// Values are in US dollars.

export const isSampleWallet = (id: string) => id.startsWith("sample-");
import type { ChartPoint, Period, TokenPosition, Wallet } from "./types";

export const sampleWallets: Wallet[] = [
  { id: "sample-main", label: "Main", address: "0x7a3f2b81c04e5d9a6f1b3c8e7d2a4f60b19c9e21", type: "evm" },
  { id: "sample-phantom", label: "Phantom", address: "8HkTq3vN7xYpR2mLcW9dJf5sGb4ZaEoU1tKiw2Qz", type: "solana" },
  { id: "sample-cold", label: "Cold storage", address: "0x19cb7e4d2a8f05b6c3e1d9a7f4b2c8e6d05a44b0", type: "evm" },
];

// Helper so each line below stays short: value is worked out as price × balance.
function position(
  walletId: string,
  symbol: string,
  name: string,
  chain: string,
  price: number,
  balance: number,
  change24h: number,
): TokenPosition {
  // tokenId: real ones come from Zerion; for samples the symbol is enough.
  return { walletId, tokenId: symbol.toLowerCase(), symbol, name, chain, price, balance, value: price * balance, change24h };
}

export const sampleTokens: TokenPosition[] = [
  position("sample-main", "ETH", "Ethereum", "Ethereum", 3540.2, 3.214, 2.8),
  position("sample-phantom", "SOL", "Solana", "Solana", 204.35, 38.5, 4.1),
  position("sample-main", "USDC", "USD Coin", "Base", 1.0, 4000, 0),
  position("sample-main", "ARB", "Arbitrum", "Arbitrum", 0.73, 2450, -1.9),
  position("sample-cold", "ETH", "Ethereum", "Arbitrum", 3540.2, 0.25, 2.8),
  position("sample-phantom", "JUP", "Jupiter", "Solana", 0.97, 1210, 6.3),
  position("sample-main", "OP", "Optimism", "Optimism", 1.93, 520, -0.7),
  position("sample-cold", "POL", "Polygon", "Polygon", 0.4, 1580, 1.2),
  position("sample-phantom", "USDC", "USD Coin", "Solana", 1.0, 300, 0),
  position("sample-main", "ETH", "Ethereum", "Base", 3540.2, 0.08, 2.8),
];

// ---------------------------------------------------------------------------
// Sample chart history
// ---------------------------------------------------------------------------

// How each period is drawn: number of points, time between points,
// how bumpy the line is, and how much the value grew over the period.
const PERIODS: Record<Period, { points: number; stepMs: number; bumpiness: number; growth: number }> = {
  "1D": { points: 25, stepMs: 60 * 60 * 1000, bumpiness: 0.006, growth: -0.011 }, // hourly
  "1W": { points: 43, stepMs: 4 * 60 * 60 * 1000, bumpiness: 0.01, growth: 0.034 }, // every 4 hours
  "1M": { points: 31, stepMs: 24 * 60 * 60 * 1000, bumpiness: 0.025, growth: 0.086 }, // daily
  "1Y": { points: 53, stepMs: 7 * 24 * 60 * 60 * 1000, bumpiness: 0.06, growth: 0.64 }, // weekly
  All: { points: 61, stepMs: 30 * 24 * 60 * 60 * 1000, bumpiness: 0.09, growth: 2.6 }, // monthly, 5 years
};

// A "seeded" random number generator: gives the same numbers every time
// for the same seed, so the sample chart doesn't jump around on reload.
function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function seedFrom(text: string) {
  let n = 0;
  for (const ch of text) n = (n * 31 + ch.charCodeAt(0)) % 2147483647;
  return n;
}

/**
 * Made-up value history for ONE wallet, ending at its current value.
 * Every wallet gets the same timestamps, so they can be added together
 * for the "all wallets" chart — the same thing we'll do with real data.
 */
export function getSampleChart(walletId: string, period: Period, currentValue: number): ChartPoint[] {
  const { points, stepMs, bumpiness, growth } = PERIODS[period];
  const random = seededRandom(seedFrom(walletId + period));
  const now = Math.floor(Date.now() / (60 * 60 * 1000)) * 60 * 60 * 1000; // rounded to the hour

  // A wallet with no (sample) balance gets a flat line at zero.
  if (currentValue <= 0) {
    return Array.from({ length: points }, (_, i) => ({ time: now - (points - 1 - i) * stepMs, value: 0 }));
  }

  // A random walk that starts and ends at 0, so the line finishes exactly on today's value.
  const walk = [0];
  for (let i = 1; i < points; i++) walk.push(walk[i - 1] + (random() - 0.5) * bumpiness * 2);
  const last = walk[points - 1];

  const startValue = currentValue / (1 + growth);
  return walk.map((w, i) => {
    const t = i / (points - 1); // 0 at the start, 1 at the end
    const trend = startValue * Math.pow(currentValue / startValue, t);
    return { time: now - (points - 1 - i) * stepMs, value: trend * Math.exp(w - t * last) };
  });
}
