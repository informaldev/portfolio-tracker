// Grouping tokens for the Tokens table (SPEC.md F2): one row per token,
// matched by Zerion's token id, with one sub-row per chain.
import type { TokenPosition } from "../types";

// One token on one chain (added up across wallets).
export type ChainRow = { chain: string; price: number; balance: number; value: number; change24h: number };

// One token across all its chains: what a table row shows.
export type TokenGroup = ChainRow & { tokenId: string; symbol: string; name: string; chains: ChainRow[] };

/** Group tokens by token id, then by chain. Biggest value first at both levels. */
export function groupTokens(tokens: TokenPosition[]): TokenGroup[] {
  const groups = new Map<string, { symbol: string; name: string; byChain: Map<string, TokenPosition[]> }>();
  for (const t of tokens) {
    let group = groups.get(t.tokenId);
    if (!group) groups.set(t.tokenId, (group = { symbol: t.symbol, name: t.name, byChain: new Map() }));
    const list = group.byChain.get(t.chain) ?? [];
    list.push(t);
    group.byChain.set(t.chain, list);
  }

  return [...groups.entries()]
    .map(([tokenId, g]): TokenGroup => {
      const chains = [...g.byChain.entries()].map(([chain, list]) => combine(chain, list)).sort((a, b) => b.value - a.value);
      return { tokenId, symbol: g.symbol, name: g.name, ...combine(chains[0].chain, chains), chains };
    })
    .sort((a, b) => b.value - a.value);
}

/** Add several holdings of the same token together. */
function combine(chain: string, parts: { price: number; balance: number; value: number; change24h: number }[]): ChainRow {
  const value = parts.reduce((sum, p) => sum + p.value, 0);
  const balance = parts.reduce((sum, p) => sum + p.balance, 0);
  // 24h change: an average weighted by value (bigger holdings count for more).
  const change24h = value ? parts.reduce((sum, p) => sum + p.change24h * p.value, 0) / value : (parts[0]?.change24h ?? 0);
  // Price: from the biggest holding (prices barely differ between chains).
  const price = [...parts].sort((a, b) => b.value - a.value)[0]?.price ?? 0;
  return { chain, price, balance, value, change24h };
}
