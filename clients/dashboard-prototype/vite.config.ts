import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { existsSync, readFileSync } from "node:fs";

// The prototype is the real dashboard (clients/dashboard) with a few files laid over it (docs/prototypes.md):
// an import of `@/x` resolves to this folder's src/x when it exists, else to the dashboard's. A relative import
// inside a dashboard file that lands on a file this folder also has gets this folder's. So the shell, the settings,
// the notifications and every framework-ui component are the dashboard's own, and only what is drawn here differs.
const here = import.meta.dirname;
const own = path.resolve(here, "src");
const dashboard = path.resolve(here, "../dashboard/src");

const dependencies = Object.keys(
  (JSON.parse(readFileSync(path.resolve(here, "package.json"), "utf8")) as { dependencies: Record<string, string> })
    .dependencies,
);

function dashboardOverlay(): Plugin {
  const shadow = (id: string): string | null => {
    const clean = id.split("?")[0] ?? id;
    if (!clean.startsWith(dashboard + path.sep)) return null;
    const mine = path.join(own, clean.slice(dashboard.length));
    return existsSync(mine) ? mine + id.slice(clean.length) : null;
  };
  return {
    name: "dashboard-overlay",
    enforce: "pre",
    async resolveId(source, importer, options) {
      const opts = { ...options, skipSelf: true };
      if (source.startsWith("@/")) {
        const rel = source.slice(2);
        const mine = await this.resolve(path.join(own, rel), importer, opts);
        if (mine) return mine;
        const base = await this.resolve(path.join(dashboard, rel), importer, opts);
        if (!base) return null;
        const over = shadow(base.id);
        return over ? { ...base, id: over } : base;
      }
      if (!importer?.startsWith(dashboard + path.sep)) return null;
      // A package a dashboard file imports (in its CSS too) comes from this folder's node_modules, as if this folder's
      // entry imported it: the dashboard's own folder has none installed, and there must be one copy of React.
      if (!source.startsWith(".") && !path.isAbsolute(source)) {
        return this.resolve(source, path.join(own, "main.tsx"), opts);
      }
      const base = await this.resolve(source, importer, opts);
      const over = base ? shadow(base.id) : null;
      return base && over ? { ...base, id: over } : null;
    },
  };
}

// A prototype: no API, no BFF. The browser answers the dashboard's calls itself (src/prototype/mock-api.ts).
export default defineConfig(({ command }) => {
  // The local ports (docs/local-ports.md). Only the dev and preview servers need them.
  const ports =
    command === "serve"
      ? JSON.parse(readFileSync(path.resolve(here, "../../ports.json"), "utf8")).ports
      : undefined;

  return {
    plugins: [dashboardOverlay(), react(), tailwindcss()],
    resolve: {
      // A dashboard file's packages come from this folder's node_modules, so there is one copy of React.
      dedupe: dependencies,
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
      chunkSizeWarningLimit: 1500,
    },
    optimizeDeps: {
      entries: ["index.html", "src/**/*.{ts,tsx}", "../dashboard/src/**/*.{ts,tsx}", "!**/*.{test,spec}.{ts,tsx}"],
    },
    // The dev server and the preview (browser tests) never run together, so they share the prototype's one port.
    preview: { port: ports?.app_prototype },
    server: {
      port: ports?.app_prototype,
      strictPort: true,
      fs: { allow: [path.resolve(here, "..")] },
    },
  };
});
