// Saving and loading this browser's data in localStorage (SPEC.md section 7).
//
// localStorage = a small storage area each browser gives each website.
// It survives reloads, but other browsers (and private windows) can't see it.
//
// Everything is wrapped in try/catch because localStorage can be blocked
// (some privacy settings) or contain damaged data — the app must keep working.
import type { HiddenToken, SavedData, Wallet } from "../types";
import { addressKey, detectWalletType } from "./addresses";

export const STORAGE_KEY = "portfolio-tracker:v1"; // "v1" lets us change the format later
export const MAX_WALLETS = 10; // SPEC.md F1
export const MAX_LABEL_LENGTH = 24;

const EMPTY: SavedData = { wallets: [], hiddenTokens: [], currency: "usd" };

/** Can we write to localStorage in this browser? */
export function isStorageAvailable(): boolean {
  try {
    const testKey = "portfolio-tracker:test";
    localStorage.setItem(testKey, "1");
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/** Read the saved data. Anything missing or damaged is replaced with safe defaults. */
export function loadData(): SavedData {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { ...EMPTY };
  }
  if (!raw) return { ...EMPTY };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...EMPTY }; // not valid JSON — start fresh rather than crash
  }
  if (!parsed || typeof parsed !== "object") return { ...EMPTY };
  const data = parsed as Partial<Record<keyof SavedData, unknown>>;

  return {
    wallets: cleanWallets(data.wallets),
    hiddenTokens: cleanHiddenTokens(data.hiddenTokens),
    currency: data.currency === "aud" ? "aud" : "usd",
  };
}

/** Save the data. Returns false if the browser refused. */
export function saveData(data: SavedData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// Keep only wallets that look right: valid address, no duplicates, max 10.
function cleanWallets(value: unknown): Wallet[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const wallets: Wallet[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const { id, label, address } = item as Record<string, unknown>;
    if (typeof id !== "string" || typeof address !== "string") continue;
    const type = detectWalletType(address);
    if (!type) continue;
    const key = addressKey(address, type);
    if (seen.has(key)) continue;
    seen.add(key);
    const cleanLabel = typeof label === "string" && label.trim() ? label.trim().slice(0, MAX_LABEL_LENGTH) : "Wallet";
    wallets.push({ id, label: cleanLabel, address, type });
    if (wallets.length === MAX_WALLETS) break;
  }
  return wallets;
}

function cleanHiddenTokens(value: unknown): HiddenToken[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (t): t is HiddenToken =>
      !!t && typeof t === "object" &&
      typeof (t as HiddenToken).chain === "string" &&
      typeof (t as HiddenToken).tokenAddress === "string" &&
      typeof (t as HiddenToken).symbol === "string",
  );
}

