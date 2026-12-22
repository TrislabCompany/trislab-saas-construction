import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { readFileSync } from "node:fs";

// A prototype: mock data only, no API, no BFF, no sign-in (docs/prototypes.md).
export default defineConfig(({ command }) => {
  // The local ports (docs/local-ports.md). Only the dev and preview servers need them.
  const ports =
    command === "serve"
      ? JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../ports.json"), "utf8")).ports
      : undefined;

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { "@": path.resolve(import.meta.dirname, "./src") },
    },
    build: {
      // A language's lazy catalog chunks are named after it, as in the real apps.
      rolldownOptions: {
        output: {
          chunkFileNames: (chunk) => {
            const language = chunk.facadeModuleId?.match(/[\\/]locales[\\/]([^\\/]+)[\\/][^\\/?]+\.json(?:\?.*)?$/)?.[1];
            return language ? `assets/${language}-[name]-[hash].js` : "assets/[name]-[hash].js";
          },
        },
      },
    },
    // The dev server and the preview (browser tests) never run together, so they share the prototype's one port.
    preview: { port: ports?.app_prototype },
    server: { port: ports?.app_prototype, strictPort: true },
  };
});
