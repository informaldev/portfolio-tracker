// The API for the portfolio tracker (runs as a Cloudflare Worker).
//
// Hono gives us a tidy way to say "when a request comes in for THIS address,
// run THIS code". Every route lives under /api/ — everything else is the
// React page, which Cloudflare serves as static files.
import { Hono } from "hono";

// `Env` describes the settings and secrets the Worker can read
// (e.g. ZERION_API_KEY in a later step). It's generated from wrangler.jsonc.
const app = new Hono<{ Bindings: Env }>();

// Health check: a quick "is the API running?" test.
app.get("/api/health", (c) => c.json({ ok: true }));

// Any other /api/... address we haven't built yet gets a clear JSON error.
app.notFound((c) => c.json({ error: "Not found" }, 404));

// If something crashes inside a route, reply with a plain error instead of
// leaking details. (Details still appear in the Cloudflare logs for us.)
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Something went wrong" }, 500);
});

export default app;
