import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));
const SRC = path("../../src/");
const FAKE_API = path("./fake-api.ts");

// Serves the real app (index.html, src/main.tsx) without the worker: every import of
// `src/lib/api` made from `src/` resolves to the fake one. No Cloudflare nor PWA plugin.
export default defineConfig({
  root: path("../.."),
  // Not the repository root: the harness must not depend on the developer's own .env
  envDir: path("."),
  cacheDir: path("../../node_modules/.vite-harness"),
  server: { port: 5311 },
  plugins: [
    {
      name: "fake-api",
      enforce: "pre",
      resolveId(id, importer) {
        return importer?.startsWith(SRC) && /\/api(\.ts)?$/.test(id) ? FAKE_API : null;
      },
    },
    react(),
    tailwindcss(),
  ],
});
