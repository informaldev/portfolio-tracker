# Portfolio Tracker

Track the combined value of up to 10 crypto wallets across EVM chains and Solana. No sign-up: each browser keeps its own wallet list.

See [SPEC.md](SPEC.md) for the full plan.

## Run it on your computer

Needs [Node.js](https://nodejs.org) (LTS version).

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. The API health check is at http://localhost:5173/api/health.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Downloads the libraries the project needs (into `node_modules/`) |
| `npm run dev` | Runs the page and the API locally, reloading as you save |
| `npm run build` | Checks the code for type errors and bundles it into `dist/` |
| `npm run lint` | Looks for common coding mistakes |
| `npm run deploy` | Builds and publishes to Cloudflare Workers |

## Where things live

| Path | What |
|---|---|
| `src/` | The page (React + Tailwind) |
| `worker/index.ts` | The API (Cloudflare Worker using Hono) |
| `wrangler.jsonc` | Cloudflare settings |
| `vite.config.ts` | Dev server and build settings |
