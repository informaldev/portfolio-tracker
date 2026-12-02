// Checking wallet addresses (SPEC.md F1).
import type { Wallet, WalletType } from "../types.ts";

// EVM: "0x" followed by exactly 40 hex characters (0–9, a–f, any capitals).
const EVM_PATTERN = /^0x[0-9a-fA-F]{40}$/;

// Solana: 32–44 "base58" characters. Base58 leaves out 0, O, I and l
// because they're easy to mix up when reading.
const SOLANA_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** Works out the wallet type, or returns null if it's not a valid address. */
export function detectWalletType(address: string): WalletType | null {
  if (EVM_PATTERN.test(address)) return "evm";
  if (SOLANA_PATTERN.test(address)) return "solana";
  return null;
}

/**
 * The form used to compare addresses for duplicates.
 * EVM addresses are the same wallet whatever the capitals ("0xAB…" = "0xab…"),
 * so we lower-case them. Solana addresses ARE case-sensitive, so we leave them.
 */
export function addressKey(address: string, type: WalletType): string {
  return type === "evm" ? address.toLowerCase() : address;
}

/** The saved wallet with this address, if there is one. */
export function findDuplicate(wallets: Wallet[], address: string, type: WalletType): Wallet | undefined {
  const key = addressKey(address, type);
  return wallets.find((w) => w.type === type && addressKey(w.address, w.type) === key);
}
