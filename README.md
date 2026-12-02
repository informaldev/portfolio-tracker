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

## Add your Zerion API key

Get a free key from the [Zerion dashboard](https://dashboard.zerion.io). The key stays on the server: never put it in `src/`, a `VITE_` variable, a commit or a chat.

**On your computer:** copy the example file, then open `.dev.vars` and replace the placeholder with your key. Git ignores `.dev.vars`.

```bash
cp .dev.vars.example .dev.vars
```

Restart `npm run dev` afterwards, because the key is only read at start-up.

**On Cloudflare (when deploying):** this command asks you to type the key in (it isn't shown or saved anywhere else).

```bash
npx wrangler secret put ZERION_API_KEY
```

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
| `worker/zerion.ts` | Talking to the Zerion API |
| `worker/cache.ts` | Keeps Zerion answers for 5 minutes |
| `wrangler.jsonc` | Cloudflare settings |
| `vite.config.ts` | Dev server and build settings |
