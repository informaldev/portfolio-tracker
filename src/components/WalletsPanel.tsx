// The list of wallets.
// - Click a wallet to filter the page to it; click again (or "All wallets") to go back.
// - "Edit" opens rename / remove (remove asks to confirm first).
// - "+ Add wallet" opens the add form; at 10 wallets it's replaced by a message.
import { useState, type FormEvent, type ReactNode } from "react";
import type { Currency, Wallet } from "../types";
import type { AddResult } from "../hooks/useWallets";
import { formatMoney, shortenAddress } from "../lib/format";
import { MAX_LABEL_LENGTH, MAX_WALLETS } from "../lib/storage";
import { isSampleWallet } from "../sampleData";
import { AddWalletForm } from "./AddWalletForm";
import { StorageNote } from "./StorageNote";
import { Skeleton } from "./Skeleton";

// A colour per wallet, for the little circle next to each one.
const WALLET_COLOURS = ["#0a5cff", "#00a05a", "#525252", "#e0a000", "#7b3fe4", "#e6261f", "#0891b2", "#db2777", "#65a30d", "#ea580c"];

type Props = {
  wallets: Wallet[];
  valueByWallet: Record<string, number>;
  total: number; // all wallets combined, for the share %
  selectedId: string | null; // null = all wallets
  onSelect: (id: string | null) => void;
  currency: Currency;
  onAdd: (label: string, address: string) => AddResult;
  onRename: (id: string, label: string) => string | null;
  onRemove: (id: string) => void;
  isFull: boolean;
  storageAvailable: boolean;
  loadingIds: Set<string>; // wallets whose balances are still loading
  walletErrors: Record<string, string>; // walletId → why it couldn't load
  unavailableIds: Set<string>; // wallets with no numbers at all
};

export function WalletsPanel(props: Props) {
  const { wallets, valueByWallet, total, selectedId, onSelect, currency, onAdd, isFull, storageAvailable, loadingIds, walletErrors, unavailableIds } = props;
  const allLoading = wallets.length > 0 && wallets.every((w) => loadingIds.has(w.id));
  const noneAvailable = wallets.length > 0 && wallets.every((w) => unavailableIds.has(w.id));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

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
            value={
              allLoading ? <Skeleton className="h-4 w-20" /> : noneAvailable ? <span className="text-neutral-400">—</span> : formatMoney(total, currency, 0)
            }
            share={noneAvailable ? "" : "100%"}
          />
        </li>
        {wallets.map((w, i) => {
          const value = valueByWallet[w.id] ?? 0;
          const colour = WALLET_COLOURS[i % WALLET_COLOURS.length];
          if (editingId === w.id) {
            return (
              <li key={w.id}>
                <EditWallet
                  wallet={w}
                  onRename={props.onRename}
                  onRemove={(id) => {
                    if (selectedId === id) onSelect(null); // don't stay filtered to a wallet that's gone
                    props.onRemove(id);
                    setEditingId(null);
                  }}
                  onClose={() => setEditingId(null)}
                />
              </li>
            );
          }
          return (
            <li key={w.id} className="flex items-center gap-1">
              <WalletRow
                selected={selectedId === w.id}
                onClick={() => onSelect(selectedId === w.id ? null : w.id)}
                dot={
                  <span className="grid h-8 w-8 place-items-center rounded-full text-sm font-bold text-white" style={{ background: colour }}>
                    {w.label[0]?.toUpperCase()}
                  </span>
                }
                title={
                  <>
                    {w.label}
                    <Tag>{w.type === "evm" ? "EVM" : "Solana"}</Tag>
                  </>
                }
                subtitle={(isSampleWallet(w.id) ? "Sample · " : "") + shortenAddress(w.address)}
                value={
                  loadingIds.has(w.id) ? (
                    <Skeleton className="h-4 w-16" />
                  ) : walletErrors[w.id] ? (
                    <span className="text-sm font-semibold text-loss" title={walletErrors[w.id]}>
                      Couldn't load
                    </span>
                  ) : unavailableIds.has(w.id) ? (
                    <span className="text-neutral-400" title="Balances aren't available right now">—</span>
                  ) : (
                    formatMoney(value, currency, 0)
                  )
                }
                share={loadingIds.has(w.id) || unavailableIds.has(w.id) ? "" : total ? `${Math.round((value / total) * 100)}%` : "—"}
              />
              <button
                type="button"
                onClick={() => {
                  setEditingId(w.id);
                  setAdding(false);
                }}
                aria-label={`Edit ${w.label}`}
                title="Rename or remove"
                className="grid h-10 w-9 shrink-0 place-items-center rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
              >
                {/* pencil icon */}
                <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M13.6 2.6a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8l-9.7 9.7-4.2 1.2a.6.6 0 0 1-.8-.7l1.2-4.3 9.7-9.7Zm-8.3 10.7-.6 2 2-.6 7.9-7.9-1.4-1.4-7.9 7.9Z" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Add a wallet, or the limit message once there are 10 */}
      <div className="mt-2 border-t border-neutral-200 px-2 pt-3 dark:border-neutral-800">
        {isFull ? (
          <p className="text-sm font-medium">You've reached the {MAX_WALLETS}-wallet limit. Remove one to add another.</p>
        ) : adding ? (
          <div className="space-y-2">
            <AddWalletForm onAdd={onAdd} onDone={() => setAdding(false)} autoFocus />
            <button type="button" onClick={() => setAdding(false)} className="w-full py-1 text-sm text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200">
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setAdding(true);
              setEditingId(null);
            }}
            className="min-h-10 w-full rounded-lg border border-dashed border-neutral-300 font-semibold text-accent hover:border-accent dark:border-neutral-700"
          >
            + Add wallet
          </button>
        )}
        <div className="mt-3">
          <StorageNote storageAvailable={storageAvailable} />
        </div>
      </div>
    </section>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="ml-1.5 rounded border border-neutral-200 px-1.5 py-px text-xs font-semibold text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Edit panel: rename the label, or remove the wallet (with a confirm step)
// ---------------------------------------------------------------------------
type EditProps = {
  wallet: Wallet;
  onRename: (id: string, label: string) => string | null;
  onRemove: (id: string) => void;
  onClose: () => void;
};

function EditWallet({ wallet, onRename, onRemove, onClose }: EditProps) {
  const [draft, setDraft] = useState(wallet.label);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function save(e: FormEvent) {
    e.preventDefault();
    const problem = onRename(wallet.id, draft);
    if (problem) setError(problem);
    else onClose();
  }

  return (
    <form
      onSubmit={save}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="my-1 space-y-2 rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900"
    >
      <label htmlFor={`rename-${wallet.id}`} className="block text-sm font-medium">
        Label
      </label>
      <input
        id={`rename-${wallet.id}`}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          setError(null);
        }}
        maxLength={MAX_LABEL_LENGTH}
        autoFocus
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-base focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 dark:border-neutral-700 dark:bg-neutral-950"
      />
      <p className="font-mono text-xs break-all text-neutral-500 dark:text-neutral-400">{wallet.address}</p>
      {error && (
        <p role="alert" className="text-sm text-loss">
          {error}
        </p>
      )}

      {confirming ? (
        <div role="alertdialog" aria-label={`Remove ${wallet.label}?`} className="rounded-lg border border-loss/30 bg-loss/5 p-3">
          <p className="text-sm">
            Remove <strong>{wallet.label}</strong>? Its balances will leave your totals. You can add it again later.
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => onRemove(wallet.id)} className="min-h-9 rounded-lg bg-loss px-3 text-sm font-semibold text-white hover:bg-loss/90">
              Yes, remove
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="min-h-9 rounded-lg px-3 text-sm font-semibold hover:bg-neutral-200 dark:hover:bg-neutral-800">
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="min-h-9 rounded-lg bg-accent px-3 text-sm font-semibold text-white hover:bg-accent/90">
            Save
          </button>
          <button type="button" onClick={onClose} className="min-h-9 rounded-lg px-3 text-sm font-semibold hover:bg-neutral-200 dark:hover:bg-neutral-800">
            Cancel
          </button>
          <button type="button" onClick={() => setConfirming(true)} className="ml-auto min-h-9 rounded-lg px-3 text-sm font-semibold text-loss hover:bg-loss/10">
            Remove wallet
          </button>
        </div>
      )}
    </form>
  );
}

// ---------------------------------------------------------------------------
// One clickable row (also used for "All wallets")
// ---------------------------------------------------------------------------
type RowProps = {
  selected: boolean;
  onClick: () => void;
  dot: ReactNode;
  title: ReactNode;
  subtitle: string;
  value: ReactNode;
  share: string;
};

function WalletRow({ selected, onClick, dot, title, subtitle, value, share }: RowProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={
        "grid w-full min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg p-2 text-left transition-colors " +
        (selected ? "bg-accent/10" : "hover:bg-neutral-100 dark:hover:bg-neutral-800/60")
      }
    >
      {dot}
      <span className="min-w-0">
        <span className="block truncate font-semibold">{title}</span>
        <span className="block truncate text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</span>
      </span>
      <span className="text-right tabular-nums">
        <span className="block whitespace-nowrap">{value}</span>
        <span className="block text-sm text-neutral-500 dark:text-neutral-400">{share}</span>
      </span>
    </button>
  );
}
