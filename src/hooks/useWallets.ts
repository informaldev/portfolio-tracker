// A "hook" bundles some React state with the actions that change it.
// This one holds the wallet list and saves it to localStorage after every change.
import { useEffect, useState } from "react";
import type { Wallet } from "../types";
import { detectWalletType, findDuplicate } from "../lib/addresses";
import { MAX_LABEL_LENGTH, MAX_WALLETS, STORAGE_KEY, isStorageAvailable, loadData, saveData } from "../lib/storage";
import { sampleWallets } from "../sampleData";

/** The result of trying to add a wallet: either it worked, or a friendly error. */
export type AddResult = { ok: true; wallet: Wallet } | { ok: false; error: string };

function newId(): string {
  // crypto.randomUUID() makes a random unique id; the fallback covers older browsers.
  try {
    return crypto.randomUUID().slice(0, 8);
  } catch {
    return Math.random().toString(36).slice(2, 10);
  }
}

export function useWallets() {
  // Checked once when the page loads.
  const [storageAvailable] = useState(isStorageAvailable);
  // Start with whatever this browser saved last time (or an empty list).
  const [wallets, setWallets] = useState<Wallet[]>(() => loadData().wallets);

  // Save a new list: update the screen, then write it to this browser.
  // We re-read the saved data first so we keep the other saved parts
  // (hidden tokens, currency) exactly as they are.
  function commit(next: Wallet[]) {
    setWallets(next);
    if (storageAvailable) saveData({ ...loadData(), wallets: next });
  }

  // If the app is open in two tabs of the same browser, keep them in step:
  // the "storage" event fires in THIS tab when ANOTHER tab saves.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setWallets(loadData().wallets);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function add(label: string, address: string): AddResult {
    const cleanAddress = address.trim();
    if (wallets.length >= MAX_WALLETS) {
      return { ok: false, error: `You've reached the ${MAX_WALLETS}-wallet limit. Remove one to add another.` };
    }
    if (!cleanAddress) return { ok: false, error: "Paste a wallet address." };
    const type = detectWalletType(cleanAddress);
    if (!type) {
      return {
        ok: false,
        error: cleanAddress.includes(".")
          ? "Names like vitalik.eth aren't supported yet. Paste the full address instead."
          : "That doesn't look like an EVM address (0x + 40 characters) or a Solana address (32–44 characters).",
      };
    }
    const duplicate = findDuplicate(wallets, cleanAddress, type);
    if (duplicate) return { ok: false, error: `That wallet is already saved as "${duplicate.label}".` };

    const wallet: Wallet = {
      id: newId(),
      label: label.trim().slice(0, MAX_LABEL_LENGTH) || `Wallet ${wallets.length + 1}`,
      address: cleanAddress,
      type,
    };
    commit([...wallets, wallet]);
    return { ok: true, wallet };
  }

  /** Returns an error message, or null if it worked. */
  function rename(id: string, label: string): string | null {
    const clean = label.trim().slice(0, MAX_LABEL_LENGTH);
    if (!clean) return "The label can't be empty.";
    commit(wallets.map((w) => (w.id === id ? { ...w, label: clean } : w)));
    return null;
  }

  function remove(id: string) {
    commit(wallets.filter((w) => w.id !== id));
  }

  /** Add the 3 sample wallets (skipping any already saved, and respecting the limit). */
  function addSamples() {
    const toAdd = sampleWallets.filter((s) => !findDuplicate(wallets, s.address, s.type));
    commit([...wallets, ...toAdd].slice(0, MAX_WALLETS));
  }

  return { wallets, storageAvailable, add, rename, remove, addSamples, isFull: wallets.length >= MAX_WALLETS };
}
