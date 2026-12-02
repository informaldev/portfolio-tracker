// The form for adding a wallet: a label and an address.
// It doesn't check the address itself — it hands both to `onAdd`
// (from useWallets), which replies with "worked" or a friendly error.
import { useState, type FormEvent } from "react";
import type { AddResult } from "../hooks/useWallets";
import { MAX_LABEL_LENGTH } from "../lib/storage";

type Props = {
  onAdd: (label: string, address: string) => AddResult;
  onDone?: () => void; // e.g. close the form after a successful add
  autoFocus?: boolean;
};

export function AddWalletForm({ onAdd, onDone, autoFocus }: Props) {
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault(); // stop the browser reloading the page (the default for forms)
    const result = onAdd(label, address);
    if (result.ok) {
      setLabel("");
      setAddress("");
      setError(null);
      onDone?.();
    } else {
      setError(result.error);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

  return (
    <form onSubmit={handleSubmit} className="space-y-2" noValidate>
      <div>
        <label htmlFor="wallet-label" className="mb-1 block text-sm font-medium">
          Label <span className="font-normal text-neutral-500 dark:text-neutral-400">(optional)</span>
        </label>
        <input
          id="wallet-label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={MAX_LABEL_LENGTH}
          placeholder="e.g. Main, Phantom, Ledger"
          autoComplete="off"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="wallet-address" className="mb-1 block text-sm font-medium">
          Wallet address
        </label>
        <input
          id="wallet-address"
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            setError(null); // clear the old error as soon as they start fixing it
          }}
          placeholder="0x… or a Solana address"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "wallet-error" : undefined}
          className={inputClass + " font-mono text-sm"}
        />
      </div>
      {error && (
        <p id="wallet-error" role="alert" className="text-sm text-loss">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="min-h-10 w-full rounded-lg bg-accent px-4 font-semibold text-white hover:bg-accent/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        Add wallet
      </button>
    </form>
  );
}
