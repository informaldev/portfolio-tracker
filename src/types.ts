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
  symbol: string; // e.g. "ETH"
  name: string; // e.g. "Ethereum"
  chain: string; // e.g. "Base"
  price: number; // price of 1 token
  balance: number; // how many tokens
  value: number; // price × balance
  change24h: number; // % change in price over 24 hours, e.g. 2.8 or -1.9
};

export type Period = "1D" | "1W" | "1M" | "1Y" | "All";

// One point on the value-over-time chart.
export type ChartPoint = {
  time: number; // timestamp in milliseconds
  value: number;
};
