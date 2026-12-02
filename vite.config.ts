import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";

// Vite runs the page while we develop and bundles it for deployment.
// Plugins:
// - react():       understands React components (.tsx files)
// - tailwindcss(): turns Tailwind class names into real CSS
// - cloudflare():  runs our Worker (the /api routes) alongside the page
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
});
