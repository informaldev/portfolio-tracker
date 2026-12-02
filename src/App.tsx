// The dashboard page. It holds the choices the person makes — which wallet
// is selected and which chart period — plus their saved wallet list
// (from useWallets), and works out everything the components show.
import { useMemo, useState } from "react";
import type { ChartPoint, Currency, Period } from "./types";
import { getSampleChart, sampleTokens } from "./sampleData";
import { useWallets } from "./hooks/useWallets";
import { TotalValue } from "./components/TotalValue";
import { PortfolioChart } from "./components/PortfolioChart";
import { WalletsPanel } from "./components/WalletsPanel";
import { ChainsPanel } from "./components/ChainsPanel";
import { TokensTable } from "./components/TokensTable";
import { EmptyState } from "./components/EmptyState";

function App() {
  // Saved wallets for THIS browser, plus the actions to change them.
  const { wallets, storageAvailable, add, rename, remove, addSamples, isFull } = useWallets();

  // The person's choices. `null` wallet = "all wallets".
  const [chosenWalletId, setChosenWalletId] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("1M");
  const currency: Currency = "usd"; // USD/AUD toggle arrives in step 9

  // If the chosen wallet has been removed, fall back to "all wallets".
  const selectedWalletId = wallets.some((w) => w.id === chosenWalletId) ? chosenWalletId : null;

  // Balances: SAMPLE ONLY until step 5. Only the sample wallets have any;
  // wallets you add yourself show US$0 for now.
  const allTokens = useMemo(() => {
    const ids = new Set(wallets.map((w) => w.id));
    return sampleTokens.filter((t) => ids.has(t.walletId));
  }, [wallets]);

  // Value of each wallet, e.g. { "sample-main": 18454, "a1b2c3d4": 0 }
  const valueByWallet = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const w of wallets) totals[w.id] = 0;
    for (const t of allTokens) totals[t.walletId] += t.value;
    return totals;
  }, [wallets, allTokens]);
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
  // (all wallets share the same timestamps). The real chart in step 8 works the same way.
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
        {wallets.length > 0 && (
          <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            Sample balances
          </span>
        )}
      </header>

      {wallets.length === 0 ? (
        <EmptyState onAdd={add} onAddSamples={addSamples} storageAvailable={storageAvailable} />
      ) : (
        <>
          {/* Layout grid.
              Phones: one column, in order — total + chart, panels, tokens.
              Desktop: left column = total + chart, then tokens underneath;
                       right column = panels, running down beside both. */}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:items-start">
            <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
              <TotalValue
                viewName={viewName}
                total={total}
                change24h={change24h}
                change24hPercent={change24hPercent}
                currency={currency}
              />
              <PortfolioChart points={chartPoints} period={period} onPeriodChange={setPeriod} currency={currency} />
            </div>

            <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <WalletsPanel
                wallets={wallets}
                valueByWallet={valueByWallet}
                total={grandTotal}
                selectedId={selectedWalletId}
                onSelect={setChosenWalletId}
                currency={currency}
                onAdd={add}
                onRename={rename}
                onRemove={remove}
                isFull={isFull}
                storageAvailable={storageAvailable}
              />
              <ChainsPanel valueByChain={valueByChain} currency={currency} />
            </div>

            <div className="min-w-0 pt-2 lg:col-start-1 lg:row-start-2">
              <TokensTable tokens={tokens} currency={currency} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
