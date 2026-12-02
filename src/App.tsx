// The dashboard page. It holds the choices the person makes — which wallet
// is selected and which chart period — plus their saved wallet list
// (useWallets) and real balances (usePortfolio), and works out everything
// the components show.
import { useMemo, useState, type ReactNode } from "react";
import type { ChartPoint, Currency, Period, TokenPosition } from "./types";
import { getSampleChart, isSampleWallet, sampleTokens } from "./sampleData";
import { useWallets } from "./hooks/useWallets";
import { usePortfolio } from "./hooks/usePortfolio";
import { formatUpdatedTime } from "./lib/format";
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

  // Real balances from Zerion (via our server) for the real wallets.
  const portfolio = usePortfolio(wallets, currency);
  const { loadingWalletIds, walletErrors, unavailableWalletIds } = portfolio;

  // If the chosen wallet has been removed, fall back to "all wallets".
  const selectedWalletId = wallets.some((w) => w.id === chosenWalletId) ? chosenWalletId : null;

  // Every token: real ones for real wallets, made-up ones for sample wallets.
  const allTokens = useMemo<TokenPosition[]>(() => {
    const sampleIds = new Set(wallets.filter((w) => isSampleWallet(w.id)).map((w) => w.id));
    return [...sampleTokens.filter((t) => sampleIds.has(t.walletId)), ...portfolio.tokens];
  }, [wallets, portfolio.tokens]);

  // Value of each wallet, e.g. { "sample-main": 18454, "a1b2c3d4": 912 }
  const valueByWallet = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const w of wallets) totals[w.id] = 0;
    for (const t of allTokens) totals[t.walletId] = (totals[t.walletId] ?? 0) + t.value;
    return totals;
  }, [wallets, allTokens]);
  const grandTotal = Object.values(valueByWallet).reduce((a, b) => a + b, 0);

  // Is the current view still waiting for its first numbers?
  const viewLoading = selectedWalletId
    ? loadingWalletIds.has(selectedWalletId)
    : wallets.length > 0 && wallets.every((w) => loadingWalletIds.has(w.id));

  // Do we have NO numbers at all for the current view (its request failed)?
  // Then show that plainly, rather than a dashboard full of misleading US$0s.
  const viewUnavailable = selectedWalletId
    ? unavailableWalletIds.has(selectedWalletId)
    : wallets.length > 0 && wallets.every((w) => unavailableWalletIds.has(w.id));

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

  // Chart: STILL SAMPLE HISTORY until step 8 — a made-up line that ends at the
  // real current value. Each wallet's line is added together point by point.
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
  const hasSamples = wallets.some((w) => isSampleWallet(w.id));
  const failedWallets = wallets.filter((w) => walletErrors[w.id]);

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
        <div className="flex flex-wrap items-center gap-2">
          {hasSamples && (
            <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
              Includes sample wallets
            </span>
          )}
          {portfolio.hasRealWallets && (
            <>
              {portfolio.updatedAt && (
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  Last updated {formatUpdatedTime(portfolio.updatedAt)}
                </span>
              )}
              <button
                type="button"
                onClick={portfolio.refresh}
                disabled={portfolio.fetching}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 text-sm font-semibold hover:border-accent hover:text-accent disabled:cursor-default disabled:opacity-60 disabled:hover:border-neutral-200 disabled:hover:text-current dark:border-neutral-800"
              >
                <svg
                  viewBox="0 0 20 20"
                  className={"h-4 w-4 " + (portfolio.fetching ? "animate-spin" : "")}
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M10 3a7 7 0 0 1 6.3 4H14a1 1 0 1 0 0 2h4a1 1 0 0 0 1-1V4a1 1 0 1 0-2 0v1.4A9 9 0 1 0 19 11a1 1 0 0 0-2-.2A7 7 0 1 1 10 3Z" />
                </svg>
                {portfolio.fetching ? "Refreshing…" : "Refresh"}
              </button>
            </>
          )}
        </div>
      </header>

      {/* Tells screen readers when balances are loading (invisible on screen) */}
      <p role="status" className="sr-only">
        {portfolio.fetching ? "Loading balances…" : ""}
      </p>

      {/* Problems loading balances (SPEC.md F8) */}
      {portfolio.error && (
        <Notice tone={portfolio.error.dailyLimit ? "warning" : "error"}>
          <span>
            {portfolio.error.dailyLimit ? (
              portfolio.error.message
            ) : (
              <>
                <strong>Couldn't load your balances.</strong> {portfolio.error.message}
              </>
            )}
          </span>
          {!portfolio.error.dailyLimit && <RetryButton onClick={portfolio.refresh} />}
        </Notice>
      )}
      {!portfolio.error && !portfolio.fetching && failedWallets.length > 0 && (
        <Notice tone="warning">
          <span>
            {failedWallets.map((w) => (
              <span key={w.id} className="block">
                <strong>{w.label}:</strong> {walletErrors[w.id]}
              </span>
            ))}
          </span>
          <RetryButton onClick={portfolio.refresh} />
        </Notice>
      )}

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
              {viewUnavailable ? (
                <div className="rounded-xl border border-dashed border-neutral-300 px-6 py-16 text-center dark:border-neutral-700">
                  <p className="font-semibold">Balances aren't available right now</p>
                  <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                    {portfolio.error?.dailyLimit ? "They'll be back once the daily limit resets." : "See the message above, or press Retry."}
                  </p>
                </div>
              ) : (
                <>
                  <TotalValue
                    viewName={viewName}
                    total={total}
                    change24h={change24h}
                    change24hPercent={change24hPercent}
                    currency={currency}
                    loading={viewLoading}
                  />
                  <PortfolioChart
                    points={chartPoints}
                    period={period}
                    onPeriodChange={setPeriod}
                    currency={currency}
                    loading={viewLoading}
                    note="Sample history for now: the real chart arrives in build step 8. The line ends at today's value."
                  />
                </>
              )}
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
                loadingIds={loadingWalletIds}
                walletErrors={walletErrors}
                unavailableIds={unavailableWalletIds}
              />
              {!viewUnavailable && <ChainsPanel valueByChain={valueByChain} currency={currency} loading={viewLoading} />}
            </div>

            {!viewUnavailable && (
              <div className="min-w-0 pt-2 lg:col-start-1 lg:row-start-2">
                <TokensTable tokens={tokens} currency={currency} loading={viewLoading} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** A coloured message box above the dashboard. */
function Notice({ tone, children }: { tone: "error" | "warning"; children: ReactNode }) {
  const colours =
    tone === "error"
      ? "border-loss/30 bg-loss/5 text-neutral-900 dark:text-neutral-100"
      : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-100";
  return (
    <div role="alert" className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${colours}`}>
      {children}
    </div>
  );
}

function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-9 shrink-0 rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-accent/90"
    >
      Retry
    </button>
  );
}

export default App;
