# Portfolio Tracker — Specification

A personal web app that shows the value of my crypto wallets across all EVM chains and Solana, in one place.

This file is the **source of truth** for what we're building. If a decision changes, update this file first, then the code.

---

## 1. Goal

- Paste in my wallet addresses **once** — the app remembers them.
- Track **several wallets at once** (EVM and Solana mixed).
- See the **combined value of all my wallets**, what I hold, and how the combined total has moved over time.
- Drill into any single wallet when I want to.
- Read-only: the app never holds private keys, never signs anything, never moves funds.
- Personal use: one user (me), locked behind a login.

---

## 2. Features (in scope)

Each feature has a short "done when" checklist so we know when it's finished.

### F1. Add, remove and remember multiple wallets

- Track **as many wallets as I like**, EVM and Solana mixed (practical limit: see "Wallet limits" below).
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

**How wallets are remembered**

- Wallets are saved in the **D1 database on the server**, not just in the browser.
- That means they're still there after a reload, after closing the browser, and when I open the site on my phone or another computer.
- Why not save them in the browser only (`localStorage`)? Browser storage is per device and can be wiped by clearing browser data. The database is one shared list wherever I open the app.
- Note: during step 3 (page with sample data) wallets aren't saved yet — saving starts in step 4.

**Wallet limits**

| Limit | Comes from | Roughly |
|---|---|---|
| Cloudflare free plan: 50 outside calls per request | Each wallet = 1 Zerion call per request | Up to ~40 wallets per page load |
| Zerion free tier: ~2,000 calls/day (chart calls capped at ~500/day) | Caching keeps repeat loads free | ~10 wallets comfortably for daily personal use |

If I outgrow these, the fix is a paid plan or longer caching — not a code rewrite.

**Done when:**
- [ ] Valid EVM and Solana addresses save; invalid ones show an error
- [ ] Adding the same address twice is blocked
- [ ] I can add at least 5 wallets (mix of EVM and Solana)
- [ ] Wallets are still there after a reload, after closing the browser, and on my phone
- [ ] Renaming a wallet's label saves
- [ ] Removing a wallet removes its balances from the totals and chart

### F2. Native and token balances across all chains

- For each wallet, show every **native coin** (ETH, POL, SOL…) and **token** (USDC, ARB, JUP…) it holds, on every chain Zerion supports.
- Tokens table columns: token (with chain underneath), price, balance, value, 24h change.
- Sorted by value, highest first.
- The same token on several chains (e.g. USDC on Base, Arbitrum and Solana) shows as **one row** that expands to show each chain.
- "By chain" panel: a horizontal bar per chain showing how much value sits on it.
- Wallets panel: each wallet's label, short address, EVM/Solana badge and value. Clicking a wallet filters the whole page to that wallet; clicking again shows all.

**Done when:**
- [ ] Totals roughly match what my wallet apps (Rabby, Phantom) show
- [ ] Wallet filter updates the total, chart, chain bars and table

### F3. Hide spam tokens

Two layers:

1. **Zerion's spam flag** — Zerion marks known scam/airdrop tokens as "trash"; we ask Zerion to leave those out.
2. **My own rules**, applied on top:
   - Hide tokens with **no price**
   - Hide tokens worth **less than US$1**
   - Hide any token I **manually hide**

- Below the table: "N hidden tokens · show" reveals them greyed out, each with an **Unhide** button.
- Manual hide/unhide choices are saved in the database.

**Done when:**
- [ ] Scam airdrops don't appear in the main table or the totals
- [ ] I can find and unhide any hidden token

### F4. Currency: USD by default, AUD toggle

- All values show in **USD** by default.
- A **USD / AUD** toggle in the header switches every number and the chart.
- The app remembers my choice on this device.
- **How:** we ask Zerion for values in the chosen currency (it supports both), rather than converting ourselves. This keeps historical chart values accurate, because Zerion uses the exchange rate from each point in time.
- Labels always show the currency, e.g. `US$48,213.40` or `A$73,766.50`, so there's no confusion.

**Done when:**
- [ ] Toggling changes the total, table, chain bars and chart
- [ ] Refreshing the page keeps the chosen currency

### F5. Combined total value

- **Default view = all wallets combined.** The big number at the top is the sum of every saved wallet.
- Shows the combined **24h change** in dollars and percent (green up, red down).
- Wallets panel shows each wallet's value **and its share of the combined total** (e.g. "Main · US$29,840 · 62%").
- Clicking a wallet switches the whole page (total, chart, chain bars, tokens) to just that wallet; an **"All wallets"** option switches back.
- The header always says which view I'm in: "Total value · all wallets" or "Total value · Main".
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
- History is available from day one (we don't have to wait for our own data to build up).
- When I add a new wallet, its past history is included in the combined chart straight away.

**Done when:**
- [ ] Each period button redraws the chart
- [ ] The last point of the chart roughly matches the total at the top
- [ ] The combined chart equals the individual wallet charts added together

### F7. Freshness and caching

- Balances are cached for **5 minutes**, chart data for **15 minutes**, so refreshing the page doesn't burn API quota.
- "Last updated" time shown in the header, plus a **Refresh** button.

### F8. Loading, empty and error states

| State | What I see |
|---|---|
| No wallets yet | A friendly prompt to add the first wallet |
| Loading | Grey placeholder shapes where the numbers will go |
| Zerion error / offline | A plain-English message and a **Retry** button |
| Rate limited (too many requests) | "Too many requests — try again in a minute" |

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
- Multiple users / sign-up

---

## 4. Tech stack

| Part | Choice | Why |
|---|---|---|
| Page (frontend) | **Vite + React + TypeScript** | React is the most common way to build interactive pages; TypeScript catches mistakes before they run; Vite makes it fast to develop |
| Styling | **Tailwind CSS** | Style things directly in the markup; easy for AI to write consistently |
| Chart | **Recharts** | Simple React chart library with area charts and tooltips |
| API (backend) | **One Cloudflare Worker using Hono** | Small server code that runs on Cloudflare's network (including Sydney). Hono is a tiny framework for defining API routes |
| Database | **Cloudflare D1** | Free SQL database that plugs straight into the Worker |
| Crypto data | **Zerion API** | One provider for balances, prices, spam flags and chart history across EVM chains and Solana |
| Hosting | **Cloudflare Workers** (free plan) | The page and the API deploy together as one project |
| Access control | **Cloudflare Access** (free) | Only my email can open the site |
| Code storage | **GitHub** (`informaldev/portfolio-tracker`, private) | Backup and history of every change |

---

## 5. How the pieces connect

```
 Browser (React page)
     │  asks for data from /api/...
     ▼
 Cloudflare Worker (Hono)  ──── holds ZERION_API_KEY (secret)
     │            │
     │            └──► D1 database (wallets, hidden tokens)
     ▼
 Zerion API (balances, prices, spam flags, chart data)
```

- The browser **only** talks to our own Worker.
- Only the Worker talks to Zerion.

---

## 6. Our API routes (served by the Worker)

| Method | Route | What it does |
|---|---|---|
| GET | `/api/health` | Returns `{ "ok": true }` — a quick "is it running?" check |
| GET | `/api/wallets` | List saved wallets |
| POST | `/api/wallets` | Add a wallet `{ label, address }` |
| PATCH | `/api/wallets/:id` | Rename a wallet's label `{ label }` |
| DELETE | `/api/wallets/:id` | Remove a wallet |
| GET | `/api/portfolio?currency=usd\|aud&wallet=all\|:id` | Combined token list and totals |
| GET | `/api/chart?period=1d\|1w\|1m\|1y\|all&currency=usd\|aud&wallet=all\|:id` | Combined value-over-time series |
| GET | `/api/hidden-tokens` | List tokens I've hidden by hand |
| POST | `/api/hidden-tokens` | Hide a token |
| DELETE | `/api/hidden-tokens/:id` | Unhide a token |

---

## 7. Database tables (D1)

**wallets**

| Column | Type | Notes |
|---|---|---|
| id | integer | Auto-numbered |
| label | text | e.g. "Main" |
| address | text | Unique |
| type | text | `evm` or `solana` |
| created_at | text | Date/time added |

**hidden_tokens**

| Column | Type | Notes |
|---|---|---|
| id | integer | Auto-numbered |
| chain | text | e.g. `ethereum`, `solana` |
| token_address | text | The token's contract/mint address |
| symbol | text | For display, e.g. `CLAIM` |
| created_at | text | Date/time hidden |

---

## 8. Zerion usage

- **Endpoints used:** wallet positions (balances, prices, spam flag) and wallet chart (value over time).
- **Settings we'll use:** wallet positions only (no DeFi), spam ("trash") filtered out, currency `usd` or `aud`.
- Exact URLs, parameter names and the login format are to be **checked against developers.zerion.io** when we build step 5 — don't guess them.
- **Plan:** free Developer tier (about 2,000 requests a day; the chart endpoint is capped at 25% of that).
- **Budget check:** 3 wallets × 2 endpoints × 2 currencies, with caching, is roughly 100–300 calls on a busy day. Well within the free tier.

---

## 9. Security rules

These are non-negotiable:

1. **The Zerion API key only ever lives on the server.**
   - Locally: in `.dev.vars` (never committed to git).
   - In production: a Cloudflare secret set with `wrangler secret put ZERION_API_KEY`.
   - Never in frontend code, never in an environment variable starting with `VITE_` (those get shipped to the browser), never in logs, never in chat.
2. The browser never calls Zerion directly.
3. `.dev.vars` and any `.env*` files are in `.gitignore`.
4. The live site is behind Cloudflare Access (only my email).
5. The app is read-only: no private keys, seed phrases or wallet connections, ever.

---

## 10. Design

- Matches the design in the build guide: https://claude.ai/artifact/FhiYZc7PbAqXFhPTqpe4F9
- Font: **Figtree**. White background (dark in dark mode).
- One blue accent `#0a5cff`; green `#00a05a` for gains; red `#e6261f` for losses.
- Layout (desktop): total + chart on the left (wider), wallets and by-chain panels on the right, tokens table full width below.

---

## 11. Build order

| Step | What | Status |
|---|---|---|
| 1 | Write this spec and CLAUDE.md | ✅ |
| 2 | Create the project, `/api/health` working, first commit | ⬜ |
| 3 | Build the page with sample data (matches design) | ⬜ |
| 4 | Add/remove wallets, saved in D1 | ⬜ |
| 5 | Connect Zerion on the server (`/api/portfolio`) | ⬜ |
| 6 | Show real balances, caching, loading/error states | ⬜ |
| 7 | Spam filtering (my own rules + manual hide) | ⬜ |
| 8 | Value-over-time chart from Zerion | ⬜ |
| 9 | USD / AUD toggle wired through everything | ⬜ |
| 10 | Deploy to Cloudflare | ⬜ |
| 11 | Lock with Cloudflare Access | ⬜ |
| 12 | (Optional) Daily snapshots with a Cron Trigger | ⬜ |

---

## 12. Ideas for later

- ENS (`name.eth`) and `.sol` name support
- Read-only balances from Australian exchanges (Swyftx, CoinSpot, Independent Reserve)
- Telegram alert when the total moves more than 5% in a day
- CSV export of holdings (e.g. a 30 June snapshot)
