// The dashboard page. It holds two choices the person makes —
// which wallet is selected, and which chart period — and works out
// everything the components show from the (sample) data.
import { useMemo, useState } from "react";
import type { ChartPoint, Currency, Period } from "./types";
import { getSampleChart, sampleTokens, sampleWallets } from "./sampleData";
import { TotalValue } from "./components/TotalValue";
import { PortfolioChart } from "./components/PortfolioChart";
import { WalletsPanel } from "./components/WalletsPanel";
import { ChainsPanel } from "./components/ChainsPanel";
import { TokensTable } from "./components/TokensTable";

function App() {
  // The person's choices. `null` wallet = "all wallets".
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("1M");
  const currency: Currency = "usd"; // USD/AUD toggle arrives in step 9

  const wallets = sampleWallets;
  const allTokens = sampleTokens;

  // Value of each wallet, e.g. { main: 29840, phantom: 14102, cold: 4270 }
  const valueByWallet = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const t of allTokens) totals[t.walletId] = (totals[t.walletId] ?? 0) + t.value;
    return totals;
  }, [allTokens]);
  const grandTotal = Object.values(valueByWallet).reduce((a, b) => a + b, 0);

  // Only the tokens for the selected wallet (or all of them).
  const tokens = selectedWalletId ? allTokens.filter((t) => t.walletId === selectedWalletId) : allTokens;
  const total = tokens.reduce((sum, t) => sum + t.value, 0);

  // 24h change: what each holding was worth yesterday = value ÷ (1 + change%).
  const yesterday = tokens.reduce((sum, t) => sum + t.value / (1 + t.change24h / 100), 0);
  const change24h = total - yesterday;
  const change24hPercent = yesterday ? (change24h / yesterday) * 100 : 0;

  // Value per chain, biggest first.
  const valueByChain = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const t of tokens) totals[t.chain] = (totals[t.chain] ?? 0) + t.value;
    return Object.entries(totals)
      .map(([chain, value]) => ({ chain, value }))
      .sort((a, b) => b.value - a.value);
  }, [tokens]);

  // Chart: get each wallet's history, then add them together point by point
  // (all wallets share the same timestamps). This is the same method the real
  // chart will use with Zerion data in step 8.
  const chartPoints = useMemo<ChartPoint[]>(() => {
    const shown = selectedWalletId ? wallets.filter((w) => w.id === selectedWalletId) : wallets;
    const perWallet = shown.map((w) => getSampleChart(w.id, period, valueByWallet[w.id] ?? 0));
    if (perWallet.length === 0) return [];
    return perWallet[0].map((point, i) => ({
      time: point.time,
      value: perWallet.reduce((sum, series) => sum + series[i].value, 0),
    }));
  }, [selectedWalletId, wallets, period, valueByWallet]);

  const viewName = wallets.find((w) => w.id === selectedWalletId)?.label ?? "all wallets";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top bar */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-lg font-extrabold">
          <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="3" className="text-accent" />
            <circle cx="12" cy="12" r="3.5" className="fill-accent" />
          </svg>
          Portfolio
        </div>
        <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
          Sample data
        </span>
      </header>

      {/* Main grid: chart side (wider) + panels side. Stacks into one column on phones. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <TotalValue
            viewName={viewName}
            total={total}
            change24h={change24h}
            change24hPercent={change24hPercent}
            currency={currency}
          />
          <PortfolioChart points={chartPoints} period={period} onPeriodChange={setPeriod} currency={currency} />
        </div>

        <div className="min-w-0 space-y-4">
          <WalletsPanel
            wallets={wallets}
            valueByWallet={valueByWallet}
            total={grandTotal}
            selectedId={selectedWalletId}
            onSelect={setSelectedWalletId}
            currency={currency}
          />
          <ChainsPanel valueByChain={valueByChain} currency={currency} />
        </div>
      </div>

      <div className="mt-8">
        <TokensTable tokens={tokens} currency={currency} />
      </div>
    </div>
  );
}

export default App;
