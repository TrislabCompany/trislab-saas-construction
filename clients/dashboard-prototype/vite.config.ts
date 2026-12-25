import { defineConfig, mergeConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { prototypeConfig } from "@trislabcompany/framework-ui-prototype/vite";
import path from "node:path";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const here = import.meta.dirname;

// The service worker (pwa/service-worker.js) needs the names of the files this build made, so that the app opens with no
// signal. It is written after them, with a version that changes when any of them does.
function serviceWorker(): Plugin {
  // Every script, style and icon, and the two font files the six languages need: not the italics, the older .woff copies
  // or the Cyrillic, Greek and Vietnamese subsets, which a browser asks for only when a text uses them.
  const kept = (name: string) => /\.(js|css|svg|png|webmanifest)$/.test(name) || /atkinson[^/]*-(latin|latin-ext)-wght-normal[^/]*\.woff2$/.test(name);
  return {
    name: "service-worker",
    apply: "build",
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter(kept);
      const fixed = ["index.html", "config.json", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png"];
      const hash = createHash("sha256").update(readFileSync(path.resolve(here, "pwa/service-worker.js")));
      for (const name of built.sort()) hash.update(name);
      for (const name of fixed) hash.update(readFileSync(path.resolve(here, name === "index.html" ? name : `public/${name}`)));
      const files = [...new Set([...fixed, ...built])].map((name) => `/${name}`);
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: readFileSync(path.resolve(here, "pwa/service-worker.js"), "utf8")
          .replace("__VERSION__", hash.digest("hex").slice(0, 12))
          .replace("__FILES__", JSON.stringify(files)),
      });
    },
  };
}

// The prototype is the real dashboard (clients/dashboard) with a few files laid over it (docs/prototypes.md). The
// overlay, the dev and preview port (app_prototype in ports.json) and the one copy of each package come from
// framework-ui-prototype; only what Construction adds to the build is here.
export default defineConfig(({ command }) =>
  mergeConfig(
    prototypeConfig({ command, root: here, base: "../dashboard", app: "dashboard", plugins: [react(), tailwindcss(), serviceWorker()] }),
    {
      build: {
        // A language's lazy catalog chunks are named after it, as in the real apps.
        rolldownOptions: {
          output: {
            chunkFileNames: (chunk: { facadeModuleId?: string | null }) => {
              const language = chunk.facadeModuleId?.match(/[\\/]locales(?:-shell)?[\\/]([^\\/]+)[\\/][^\\/?]+\.json(?:\?.*)?$/)?.[1];
              return language ? `assets/${language}-[name]-[hash].js` : "assets/[name]-[hash].js";
            },
          },
        },
      },
    },
  ),
);
