# Portfolio Tracker — Specification

A free web app that shows the combined value of up to 10 crypto wallets across all EVM chains and Solana, in one place. No sign-up needed.

This file is the **source of truth** for what we're building. If a decision changes, update this file first, then the code.

---

## 1. Goal

- Paste in wallet addresses **once** — the browser remembers them.
- Track **up to 10 wallets at once** (EVM and Solana mixed).
- See the **combined value of all wallets**, what they hold, and how the combined total has moved over time.
- Drill into any single wallet.
- **No accounts.** Each browser is treated as a separate person with its own private wallet list.
- Read-only: the app never holds private keys, never signs anything, never moves funds.

---

## 2. Features (in scope)

Each feature has a short "done when" checklist so we know when it's finished.

### F1. Add, remove and remember up to 10 wallets

- Save **up to 10 wallets** per browser, EVM and Solana mixed.
- Add a wallet with a **label** (e.g. "Main", "Phantom") and an **address**.
- Rename a wallet's label at any time.
- The app works out the wallet type from the address:

  | Type | Rule | Example |
  |---|---|---|
  | EVM | `0x` followed by 40 hex characters (0–9, a–f) | `0x7a3f…9e21` |
  | Solana | 32–44 base58 characters (no `0`, `O`, `I`, `l`) | `8HkT…w2Qz` |
  | Anything else | Rejected with a friendly message | — |

- One EVM address covers **every** EVM chain (Ethereum, Base, Arbitrum, etc.), so it's added once, not once per chain.
- Remove a wallet with a confirm step built into the page.
- When 10 wallets are saved, the Add form is replaced by a message: "You've reached the 10-wallet limit. Remove one to add another."
- A counter shows how many slots are used, e.g. "7 of 10 wallets".
- The first-visit screen offers **"Explore with 3 sample wallets"**. These load as normal saved wallets (ids start with `sample-`, shown as "Sample · 0x…") so the dashboard can be tried before adding real ones. Sample wallets keep their made-up balances and are never sent to the server; every other wallet shows real balances from Zerion (step 6). The header says "Includes sample wallets" while any are saved.

**How wallets are remembered (no accounts)**

- Wallets are saved in the browser's **localStorage** — a small storage area each browser gives each website.
- So:

  | Situation | What happens |
  |---|---|
  | Reload the page / close and reopen the browser | Wallets are still there |
  | Open the site in a **different browser** (or on another device) | Empty list — treated as a different person |
  | Private / incognito window | Empty list, forgotten when the window closes |
  | Clear browser data for the site | List is wiped |

- The **server never stores wallet lists**. The page sends the saved addresses with each request; the server looks them up and forgets them.
- The page shows a small note: "Your wallets are saved in this browser only."
- If localStorage is blocked (some privacy settings), the app still works for that visit and shows: "This browser won't let us save your wallets, so they'll be forgotten when you leave."

**Done when:**
- [ ] Valid EVM and Solana addresses save; invalid ones show an error
- [ ] Adding the same address twice is blocked
- [ ] The 11th wallet is blocked with a clear message
- [ ] Wallets are still there after a reload and after closing the browser
- [ ] A different browser (or a private window) starts with an empty list
- [ ] Renaming a wallet's label saves
- [ ] Removing a wallet removes its balances from the totals and chart

### F2. Native and token balances across all chains

- For each wallet, show every **native coin** (ETH, POL, SOL…) and **token** (USDC, ARB, JUP…) it holds, on every chain Zerion supports.
- Tokens table columns: token (with chain underneath), price, balance, value, 24h change.
- Sorted by value, highest first.
- The same token on several chains (e.g. USDC on Base, Arbitrum and Solana) shows as **one row** that expands to show each chain.
- "By chain" panel: a horizontal bar per chain showing how much value sits on it.

**Done when:**
- [ ] Totals roughly match what the wallet apps (Rabby, Phantom) show

### F3. Hide spam tokens

Two layers:

1. **Zerion's spam flag** — Zerion marks known scam/airdrop tokens as "trash"; we ask Zerion to leave those out.
2. **Our own rules**, applied on top:
   - Hide tokens with **no price**
   - Hide tokens worth **less than US$1**
   - Hide any token the person **manually hides**

- Below the table: "N hidden tokens · show" reveals them greyed out, each with an **Unhide** button.
- Manual hide/unhide choices are saved in **this browser** (localStorage), like the wallets.

**Done when:**
- [ ] Scam airdrops don't appear in the main table or the totals
- [ ] Any hidden token can be found and unhidden

### F4. Currency: USD by default, AUD toggle

- All values show in **USD** by default.
- A **USD / AUD** toggle in the header switches every number and the chart.
- The choice is remembered in this browser.
- **How:** we ask Zerion for values in the chosen currency (it supports both), rather than converting ourselves. This keeps historical chart values accurate, because Zerion uses the exchange rate from each point in time.
- Labels always show the currency, e.g. `US$48,213.40` or `A$73,766.50`.

**Done when:**
- [ ] Toggling changes the total, table, chain bars and chart
- [ ] Reloading the page keeps the chosen currency

### F5. Combined total value

- **Default view = all wallets combined.** The big number at the top is the sum of every saved wallet.
- Shows the combined **24h change** in dollars and percent (green up, red down).
- Wallets panel shows each wallet's value **and its share of the combined total** (e.g. "Main · US$29,840 · 62%").
- Clicking a wallet switches the whole page (total, chart, chain bars, tokens) to just that wallet; an **"All wallets"** option switches back.
- The header always says which view is showing: "Total value · all wallets" or "Total value · Main".
- Respects the currency toggle.

**Done when:**
- [ ] The combined total equals the sum of the individual wallet values
- [ ] The wallet shares add up to 100%
- [ ] Switching between "All wallets" and one wallet updates every part of the page

### F6. Portfolio value chart

- Area chart of the **combined value of all wallets** over time (or one wallet, when filtered).
- Period buttons: **1D, 1W, 1M, 1Y, All**.
- Above the chart: change over the selected period in dollars and percent.
- Hover (or tap on phone) shows the date and value at that point.
- Data comes from Zerion's wallet chart endpoint, called once per wallet, then **added together by timestamp**.
- History is available from day one, including for a wallet that was just added.

**Done when:**
- [ ] Each period button redraws the chart
- [ ] The last point of the chart roughly matches the total at the top
- [ ] The combined chart equals the individual wallet charts added together

### F7. Freshness and caching

- *Caching* = the server keeps a recent answer for a few minutes so it doesn't ask Zerion again.
- Balances are cached for **5 minutes**, chart data for **15 minutes**, **per wallet address**. If two people track the same address, they share the cached answer.
- "Last updated" time shown in the header (the oldest "as at" time of the numbers on screen, since cached answers can be up to 5 minutes old), plus a **Refresh** button.
- **Refresh** asks the server to skip cached answers, but only ones **older than 1 minute**, so pressing it repeatedly can't use up the Zerion quota.
- Zerion errors are never cached. Adding a wallet only costs a Zerion call for the new address; the others come from the cache.
- How: Cloudflare's **Workers Cache API** (`worker/cache.ts`), keyed by a made-up internal web address per address + currency. Each answer is stored in one Cloudflare data centre, not worldwide.
- **To check at deploy (step 10):** Cloudflare's docs disagree on whether the Cache API works on a `….workers.dev` address. If it doesn't, use a custom domain (or switch to Workers KV).

### F8. Loading, empty and error states

| State | What the person sees |
|---|---|
| No wallets yet | A friendly prompt to add the first wallet, plus the "saved in this browser only" note |
| Loading | Grey placeholder shapes where the numbers will go. While refreshing, the old numbers stay and the Refresh button says "Refreshing…"; a newly added wallet shows a placeholder until it loads |
| Zerion error / offline | A plain-English message and a **Retry** button |
| One wallet fails, others work | The others show normally; that wallet says "Couldn't load", with its reason and a **Retry** button above the dashboard |
| No numbers at all for the view | "Balances aren't available right now" instead of the dashboard, and "—" for wallet values (never a misleading US$0) |
| Too many requests | "Too many requests — try again in a minute" |
| Daily data limit reached | "The tracker has hit its daily data limit. Try again later." |

### F9. Works on phone and in dark mode

- Layout stacks into one column on a phone; nothing scrolls sideways.
- Follows the device's light/dark setting.

---

## 3. Out of scope

Not building these (at least not now):

- DeFi positions (lending, liquidity pools, staking in protocols)
- NFTs
- Cost basis, profit/loss on trades
- Tax reports or calculations
- Sending, swapping or signing transactions
- Accounts, sign-up, login, or syncing a wallet list between browsers
- Our own stored history (daily snapshots) — not possible without the server knowing wallet lists

---

## 4. Tech stack

| Part | Choice | Why |
|---|---|---|
| Page (frontend) | **Vite + React + TypeScript** | React is the most common way to build interactive pages; TypeScript catches mistakes before they run; Vite makes it fast to develop |
| Styling | **Tailwind CSS** | Style things directly in the markup; easy for AI to write consistently |
| Chart | **Recharts** | Simple React chart library with area charts and tooltips |
| API (backend) | **One Cloudflare Worker using Hono** | Small server code that runs on Cloudflare's network (including Sydney). Hono is a tiny framework for defining API routes |
| Saved wallets, hidden tokens, currency choice | **Browser localStorage** | Gives "each browser = its own person" with no accounts |
| Short-term cache | **Workers Cache API** | Free, built into Workers |
| Crypto data | **Zerion API** | One provider for balances, prices, spam flags and chart history across EVM chains and Solana |
| Hosting | **Cloudflare Workers** (free plan) | The page and the API deploy together as one project |
| Code storage | **GitHub** (`informaldev/portfolio-tracker`, private) | Backup and history of every change |

**Not used (for now):** Cloudflare D1 (database). It was planned for saved wallets, but wallets now live in the browser. We can add it later if we ever need server-side storage.

---

## 5. How the pieces connect

```
 Browser (React page)
   └─ localStorage: up to 10 wallets, hidden tokens, currency choice
     │  sends saved addresses to /api/...
     ▼
 Cloudflare Worker (Hono)  ──── holds ZERION_API_KEY (secret)
     │                          checks: ≤10 addresses, valid format
     │                          caches answers per address (5–15 min)
     ▼
 Zerion API (balances, prices, spam flags, chart data)
```

- The browser **only** talks to our own Worker.
- Only the Worker talks to Zerion.
- Nothing about who is using the app is stored on the server.

---

## 6. Our API routes (served by the Worker)

The page sends its wallet addresses in the request body (`POST`), so they don't end up in web addresses or logs.

| Method | Route | Body | What it does |
|---|---|---|---|
| GET | `/api/health` | — | Returns `{ "ok": true }` — a quick "is it running?" check |
| POST | `/api/portfolio` | `{ addresses: [...], currency: "usd" \| "aud" }` | Token list for each address (see below) |
| POST | `/api/chart` | `{ addresses: [...], currency, period: "1d" \| "1w" \| "1m" \| "1y" \| "all" }` | Value-over-time series for each address |

**Server-side checks on every request:**

- At most **10 addresses**; anything more is rejected.
- Every address must be a valid EVM or Solana address.
- `currency` and `period` must be one of the allowed values.

Filtering to a single wallet and combining wallets is done **in the page**, from the per-address results.

**`/api/portfolio` request:** `{ addresses, currency, refresh? }`. `refresh: true` (sent by the Refresh and Retry buttons) skips cached answers older than 1 minute.

**`/api/portfolio` answer** (types `PortfolioResponse` and `ApiToken` in `src/types.ts`):

```json
{
  "currency": "usd",
  "wallets": [
    { "address": "0x…", "updatedAt": 1796180460000, "tokens": [{ "tokenId": "eth", "symbol": "ETH", "name": "Ethereum", "chain": "Ethereum", "price": 3540.2, "balance": 2, "value": 7080.4, "change24h": 2.8 }] },
    { "address": "8Hk…", "error": "Zerion is still loading this wallet. Try again in a minute." }
  ]
}
```

- One entry per address, in the order sent. Tokens are `TokenPosition` without `walletId` (the server never sees wallet ids or labels; the page adds them).
- `tokenId` is Zerion's id for the token, the same on every chain. The Tokens table groups by it (never by symbol, so a scam "ETH" can't merge with real ETH).
- `updatedAt` is when Zerion gave those numbers (milliseconds since 1970).
- If one wallet fails, it gets an `error` and the others still come back.

| Status | When |
|---|---|
| 200 | Normal answer (some wallets may have an `error`) |
| 400 | Bad request: not JSON, wrong currency, 0 or more than 10 addresses, an invalid or duplicate address |
| 429 | Zerion's daily limit is used up: "The tracker has hit its daily data limit. Try again later." |
| 500 | The server has no Zerion key set up |
| 502 | Zerion rejected the server's key |

---

## 7. What's stored where

| Data | Where | Who can see it |
|---|---|---|
| Wallet list (label, address, type) | This browser's localStorage | Only this browser |
| Manually hidden tokens | This browser's localStorage | Only this browser |
| USD/AUD choice | This browser's localStorage | Only this browser |
| Zerion answers | Worker cache, 5–15 minutes, keyed by address | Nobody directly; expires automatically |
| Zerion API key | Cloudflare secret | Only the Worker |

**localStorage format (one key, `portfolio-tracker:v1`):**

```json
{
  "wallets": [{ "id": "a1b2", "label": "Main", "address": "0x…", "type": "evm" }],
  "hiddenTokens": [{ "chain": "ethereum", "tokenAddress": "0x…", "symbol": "CLAIM" }],
  "currency": "usd"
}
```

The `v1` in the name lets us change the format later without breaking older saved data.

---

## 8. Zerion usage and limits

- **Endpoints used:** wallet positions (balances, prices, spam flag), wallet chart (value over time) and the chains list (display names).
- **Settings:** wallet positions only (no DeFi), spam ("trash") filtered out, currency `usd` or `aud`.
- **Checked against developers.zerion.io (step 5, Dec 2026):**

| What | Detail |
|---|---|
| Login | HTTP Basic auth: `Authorization: Basic ` + base64 of `API_KEY:` (key = username, empty password) |
| Balances | `GET https://api.zerion.io/v1/{evm\|solana}/wallets/{address}/positions/` with `filter[positions]=only_simple`, `filter[trash]=only_non_trash`, `currency=usd\|aud`, `sort=value` |
| Pages | Positions are **not paginated**: one call per wallet returns every token |
| Chain names | `GET /v1/chains/` → `attributes.name`; kept in memory for a day |
| Quota | `only_simple` counts as a normal request; charts (and DeFi positions) count toward the smaller 25% "advanced" quota |
| Errors | 401 bad key · 429 too many (headers `RateLimit-Org-Day-Remaining` / `-Month-Remaining` = `0` means quota used up) · 503 data still being prepared · 400 bad parameters |
| Wallet sets | **Not used.** A wallet set is at most 1 EVM + 1 Solana address and returns them merged, so it can't do 10 wallets or say which wallet holds what. We make one call per wallet. |

- **Checked with real data (step 5):**
  - `percent_1d` is already a percent: `-2.47` means −2.47%.
  - The token's id is in `relationships.fungible.data.id`. The docs also list `fungible_info.id`, but real answers don't include it.
  - Zerion can list the same token twice in one wallet (on Solana: SOL in the wallet + SOL locked as rent). The server adds these into one row per token per chain.
  - Zerion's trash filter misses a lot: one well-known wallet returned 6,127 tokens (≈760 KB), mostly unpriced airdrops. Step 7's spam rules handle this.
- **Calls are made one wallet after another** (not all at once) to stay under the per-second limit, with up to 2 automatic retries after a short wait.
- **Plan:** free Developer tier — **2,000 requests a day and 3 a second** (confirmed from Zerion's response headers), with the chart endpoint capped at about 500 a day (25%).

**What that means now the site is open to anyone:**

| Usage | Zerion calls (before caching) |
|---|---|
| One person, 10 wallets, one page load | ~10 (balances) + ~10 (chart) |
| Free tier per day | ~100 full page loads with 10 wallets, or ~50 if they all look at the chart |

- Caching per address cuts this a lot for repeat visits.
- **Cloudflare limit:** 50 outside calls per request on the free plan, so 10 wallets per request fits easily.
- If more people use it than the free tier allows, the choices are: Zerion Builder (US$149/month), longer caching, or lower limits per visitor.

---

## 9. Security and privacy rules

These are non-negotiable:

1. **The Zerion API key only ever lives on the server.**
   - Locally: in `.dev.vars` (never committed to git).
   - In production: a Cloudflare secret set with `wrangler secret put ZERION_API_KEY`.
   - Never in frontend code, never in an environment variable starting with `VITE_` (those get shipped to the browser), never in logs, never in chat.
2. The browser never calls Zerion directly.
3. `.dev.vars` and any `.env*` files are in `.gitignore`.
4. **The server never stores wallet lists** and never logs wallet addresses.
5. **Protect the quota** (the site is public, but used by very few people):
   - Max 10 addresses per request (checked on the server, not just the page)
   - Caching, so repeat visits don't use up Zerion calls
   - Friendly message when Zerion's daily limit is reached
   - **No rate limiting for now.** On free plans the worst case is the app stopping until the daily limit resets — no bill. Add it (build step 11) if any of these happen:
     - Moving to a **paid plan with overage charges**
     - **Sharing the link publicly** (Reddit, X, etc.)
     - **Unexpected usage** in the Zerion or Cloudflare dashboards
   - Keep the link private while it's just me.
6. The app is read-only: no private keys, seed phrases or wallet connections, ever.
7. The page says clearly: "Your wallets are saved in this browser only."

---

## 10. Design

- Matches the design in the build guide: https://claude.ai/artifact/FhiYZc7PbAqXFhPTqpe4F9
- Font: **Figtree**. White background (dark in dark mode).
- One blue accent `#0a5cff`; green `#00a05a` for gains; red `#e6261f` for losses.
- Layout (desktop): total + chart on the left (wider), wallets and by-chain panels on the right, tokens table full width below.
- Wallets panel shows the "7 of 10 wallets" counter and the "saved in this browser only" note.

---

## 11. Build order

| Step | What | Status |
|---|---|---|
| 1 | Write this spec and CLAUDE.md | ✅ |
| 2 | Create the project, `/api/health` working, first commit | ✅ |
| 3 | Build the page with sample data (matches design) | ✅ |
| 4 | Add/remove/rename up to 10 wallets, saved in this browser | ✅ |
| 5 | Connect Zerion on the server (`/api/portfolio`) with address checks | ✅ |
| 6 | Show real balances, caching, loading/error states | ✅ |
| 7 | Spam filtering (our own rules + manual hide) | ⬜ |
| 8 | Value-over-time chart from Zerion (`/api/chart`) | ⬜ |
| 9 | USD / AUD toggle wired through everything | ⬜ |
| 10 | Deploy to Cloudflare | ⬜ |
| 11 | *Optional:* add rate limiting if usage grows or before a paid plan | ⬜ |

---

## 12. Ideas for later

- **Rate limiting before sharing publicly:** cap requests per visitor (e.g. 30 a minute) with Workers Rate Limiting
- **Spending cap on any paid plan:** turn off overage charges so a bot can't run up a bill
- **Move my list to another browser:** export the wallet list as a file (or a copyable code) and import it elsewhere — still no account needed
- ENS (`name.eth`) and `.sol` name support
- Read-only balances from Australian exchanges (Swyftx, CoinSpot, Independent Reserve)
- CSV export of holdings (e.g. a 30 June snapshot)
