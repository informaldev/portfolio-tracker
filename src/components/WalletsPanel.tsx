// The list of wallets. Clicking one filters the whole page to that wallet;
// clicking it again (or "All wallets") goes back to the combined view.
import type { ReactNode } from "react";
import type { Currency, Wallet } from "../types";
import { formatMoney, shortenAddress } from "../lib/format";

export const MAX_WALLETS = 10; // SPEC.md F1

// A colour per wallet, for the little circle next to each one.
const WALLET_COLOURS = ["#0a5cff", "#00a05a", "#525252", "#e0a000", "#7b3fe4", "#e6261f", "#0891b2", "#db2777", "#65a30d", "#ea580c"];

type Props = {
  wallets: Wallet[];
  valueByWallet: Record<string, number>;
  total: number; // all wallets combined, for the share %
  selectedId: string | null; // null = all wallets
  onSelect: (id: string | null) => void;
  currency: Currency;
};

export function WalletsPanel({ wallets, valueByWallet, total, selectedId, onSelect, currency }: Props) {
  return (
    <section className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
      <div className="flex items-baseline justify-between px-2 pb-2">
        <h2 className="font-bold">Wallets</h2>
        <span className="text-sm text-neutral-500 dark:text-neutral-400">
          {wallets.length} of {MAX_WALLETS} wallets
        </span>
      </div>

      <ul>
        <li>
          <WalletRow
            selected={selectedId === null}
            onClick={() => onSelect(null)}
            dot={<span className="grid h-8 w-8 place-items-center rounded-full bg-neutral-100 text-xs font-bold dark:bg-neutral-800">All</span>}
            title="All wallets"
            subtitle="Combined"
            value={formatMoney(total, currency, 0)}
            share="100%"
          />
        </li>
        {wallets.map((w, i) => {
          const value = valueByWallet[w.id] ?? 0;
          return (
            <li key={w.id}>
              <WalletRow
                selected={selectedId === w.id}
                onClick={() => onSelect(selectedId === w.id ? null : w.id)}
                dot={
                  <span
                    className="grid h-8 w-8 place-items-center rounded-full text-sm font-bold text-white"
                    style={{ background: WALLET_COLOURS[i % WALLET_COLOURS.length] }}
                  >
                    {w.label[0]}
                  </span>
                }
                title={
                  <>
                    {w.label}
                    <span className="ml-1.5 rounded border border-neutral-200 px-1.5 py-px text-xs font-semibold text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                      {w.type === "evm" ? "EVM" : "Solana"}
                    </span>
                  </>
                }
                subtitle={shortenAddress(w.address)}
                value={formatMoney(value, currency, 0)}
                share={total ? `${Math.round((value / total) * 100)}%` : "—"}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type RowProps = {
  selected: boolean;
  onClick: () => void;
  dot: ReactNode;
  title: ReactNode;
  subtitle: string;
  value: string;
  share: string;
};

function WalletRow({ selected, onClick, dot, title, subtitle, value, share }: RowProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={
        "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg p-2 text-left transition-colors " +
        (selected ? "bg-accent/10" : "hover:bg-neutral-100 dark:hover:bg-neutral-800/60")
      }
    >
      {dot}
      <span className="min-w-0">
        <span className="block truncate font-semibold">{title}</span>
        <span className="block text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</span>
      </span>
      <span className="text-right tabular-nums">
        <span className="block whitespace-nowrap">{value}</span>
        <span className="block text-sm text-neutral-500 dark:text-neutral-400">{share}</span>
      </span>
    </button>
  );
}
