// The "shapes" of the data the dashboard works with.
// TypeScript uses these to warn us if we, say, misspell a field or
// forget one. When real Zerion data arrives (step 5+), it gets converted
// into these same shapes, so the components don't need to change.

export type Currency = "usd" | "aud";

export type WalletType = "evm" | "solana";

export type Wallet = {
  id: string;
  label: string; // e.g. "Main"
  address: string; // full address, e.g. "0x7a3f…"
  type: WalletType;
};

// One token held by one wallet on one chain.
export type TokenPosition = {
  walletId: string;
  tokenId: string; // Zerion's id for the token: the same on every chain (e.g. ETH on Base and Arbitrum)
  symbol: string; // e.g. "ETH"
  name: string; // e.g. "Ethereum"
  chain: string; // e.g. "Base"
  price: number; // price of 1 token
  balance: number; // how many tokens
  value: number; // price × balance
  change24h: number; // % change in price over 24 hours, e.g. 2.8 or -1.9
};

// ---------------------------------------------------------------------------
// What the server sends back from POST /api/portfolio (SPEC.md section 6).
// The server only knows addresses (never your labels or wallet ids), so each
// token is a TokenPosition without `walletId`. The page adds it in step 6.
// ---------------------------------------------------------------------------
export type ApiToken = Omit<TokenPosition, "walletId">;

// One result per address, in the same order they were sent.
// If Zerion couldn't read one wallet, it gets an `error` instead of tokens,
// and the other wallets still come back.
// `updatedAt` = when Zerion gave us these numbers (milliseconds since 1970).
// It can be up to 5 minutes ago, because the server caches answers.
export type WalletResult =
  | { address: string; tokens: ApiToken[]; updatedAt: number }
  | { address: string; error: string };

export type PortfolioResponse = {
  currency: Currency;
  wallets: WalletResult[];
};

// A token the person has hidden by hand (used in step 7).
export type HiddenToken = {
  chain: string;
  tokenAddress: string;
  symbol: string;
};

// Everything we save in this browser's localStorage (SPEC.md section 7).
export type SavedData = {
  wallets: Wallet[];
  hiddenTokens: HiddenToken[];
  currency: Currency;
};

export type Period = "1D" | "1W" | "1M" | "1Y" | "All";

// One point on the value-over-time chart.
export type ChartPoint = {
  time: number; // timestamp in milliseconds
  value: number;
};
