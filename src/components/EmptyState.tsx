// The first screen when no wallets are saved in this browser.
import type { AddResult } from "../hooks/useWallets";
import { MAX_WALLETS } from "../lib/storage";
import { AddWalletForm } from "./AddWalletForm";
import { StorageNote } from "./StorageNote";

type Props = {
  onAdd: (label: string, address: string) => AddResult;
  onAddSamples: () => void;
  storageAvailable: boolean;
};

export function EmptyState({ onAdd, onAddSamples, storageAvailable }: Props) {
  return (
    <section className="mx-auto max-w-md py-8 sm:py-14">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Track your crypto in one place</h1>
      <p className="mt-3 text-neutral-600 dark:text-neutral-400">
        Add up to {MAX_WALLETS} wallets (EVM and Solana) to see their combined value. No sign-up needed, and nothing is
        ever signed or sent.
      </p>

      <div className="mt-6 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
        <AddWalletForm onAdd={onAdd} autoFocus />
      </div>

      <div className="mt-4 flex items-center gap-3 text-sm text-neutral-500 dark:text-neutral-400">
        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
        or
        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
      </div>
      <button
        type="button"
        onClick={onAddSamples}
        className="mt-4 min-h-10 w-full rounded-lg border border-neutral-300 px-4 font-semibold hover:border-neutral-500 dark:border-neutral-700 dark:hover:border-neutral-500"
      >
        Explore with 3 sample wallets
      </button>

      <div className="mt-6">
        <StorageNote storageAvailable={storageAvailable} />
      </div>
    </section>
  );
}
