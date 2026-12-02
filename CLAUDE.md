# CLAUDE.md

Instructions for any Claude session working on this project.

## About me

- I'm a **complete beginner** at coding. I'm building this project to **learn**, by prompting.
- I'm in **Australia**. Use Australian English spelling (colour, initialise) and Australian context where relevant.
- I prefer **dot points and tables** over long paragraphs.

## How to work with me

1. **Explain every change in plain English.**
   - Before: say what you're about to do and why.
   - After: summarise what changed, which files, and what each change does.
2. **Explain commands before running them** — what the command does and what to expect.
3. **Define jargon** the first time it comes up (e.g. "a *migration* is a script that creates or changes database tables").
4. **One step at a time.** Keep changes small enough that I can check them. Don't jump ahead to later build steps unless I ask.
5. **Tell me how to check it worked** at the end of each step (what to open, what I should see).
6. **When something breaks,** explain what the error means in plain English, then fix it.
7. **Ask before big or risky changes** (deleting files, changing the tech stack, rewriting large parts of the code).
8. **Suggest a git commit** after each working step, with a clear message.
9. Offer **one or two short "further suggestions"** at the end where useful.

## Project rules

- **`SPEC.md` is the source of truth.** Read it before starting work. If a decision changes, update `SPEC.md` too, and tick off the build-order table as steps are finished.
- **The Zerion API key must only ever live on the server** (the Cloudflare Worker).
  - Never put it in frontend code, `VITE_` variables, logs, commits or chat.
  - Never ask me to paste it into the chat — tell me which file or command to type it into myself.
- Keep `.dev.vars` and `.env*` files out of git.
- Check the Zerion docs (developers.zerion.io) for exact endpoint details rather than guessing.
- Currency: **USD by default**, with an AUD toggle. Always label amounts `US$` or `A$`.
- Read-only app: never add anything that handles private keys, seed phrases or transactions.
- **No accounts.** Each browser is a separate person: wallets (max 10), hidden tokens and currency choice live in that browser's localStorage.
- **The server never stores wallet lists** and never logs wallet addresses. It checks every request (≤10 valid addresses) and caches Zerion answers. No rate limiting for now (few users, free plans); see SPEC.md section 9 for when to add it.

## Project facts

- Repo: `informaldev/portfolio-tracker` (private, GitHub)
- Stack: Vite + React + TypeScript + Tailwind, Recharts, Cloudflare Worker (Hono), browser localStorage, Zerion API (no database for now)
- Design reference: https://claude.ai/artifact/FhiYZc7PbAqXFhPTqpe4F9

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install libraries |
| `npm run dev` | Run page + API locally at http://localhost:5173 |
| `npm run build` | Type-check (TypeScript) and bundle into `dist/` |
| `npm run lint` | Check for common mistakes (oxlint) |
| `npm run deploy` | Build and publish to Cloudflare Workers |
| `npm run cf-typegen` | Regenerate `worker-configuration.d.ts` after changing `wrangler.jsonc` |

## Code layout

- `src/` — the page (React + Tailwind). Design tokens (font, accent/gain/loss colours) are in `src/index.css` under `@theme`.
  - `src/types.ts` — shared data shapes (Wallet, TokenPosition, SavedData…)
  - `src/lib/storage.ts` — localStorage load/save for `portfolio-tracker:v1` (copes with blocked storage and damaged data)
  - `src/lib/addresses.ts` — EVM/Solana detection and duplicate checks
  - `src/hooks/useWallets.ts` — the saved wallet list and its actions (add, rename, remove, addSamples)
  - `src/hooks/usePortfolio.ts` — real balances from `/api/portfolio` for the non-sample wallets, plus loading/error state and `refresh()`
  - `src/lib/tokens.ts` — groups tokens into one row per token (by `tokenId`) with a sub-row per chain
  - `src/components/Skeleton.tsx` — grey loading placeholder
  - `src/sampleData.ts` — made-up balances for `sample-` wallets, and the sample chart history (until step 8)
- `worker/index.ts` — the API (Hono). All routes live under `/api/`. `POST /api/portfolio` checks the request, then asks Zerion about each wallet.
- `worker/zerion.ts` — talking to Zerion (login, positions, chain names) and converting answers into our shapes.
- `worker/cache.ts` — keeps each address's Zerion answer for 5 minutes (Workers Cache API).
- `.dev.vars` — the Zerion key for local development (ignored by git). `.dev.vars.example` shows the format.
- `wrangler.jsonc` — Cloudflare settings. `assets.run_worker_first: ["/api/*"]` makes sure `/api/` requests always reach the Worker.

## Known issues

- `npm audit` reports a "high" issue in `ws`, a library used only by the local dev server (not shipped to the live site). Don't run `npm audit fix --force` — it downgrades the Cloudflare Vite plugin and breaks the project. Update Cloudflare's packages normally when a fix is released.
