import { defineConfig, mergeConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { prototypeConfig } from "@trislabcompany/framework-ui-prototype/vite";
import { serviceWorker } from "../dashboard/pwa/vite-plugin";

const here = import.meta.dirname;

// The prototype is the real dashboard (clients/dashboard) with a few files laid over it (docs/prototypes.md). The
// overlay, the dev and preview port (app_prototype in ports.json) and the one copy of each package come from
// framework-ui-prototype; only what Construction adds to the build is here.
export default defineConfig(({ command }) =>
  mergeConfig(
    prototypeConfig({ command, root: here, base: "../dashboard", app: "dashboard", plugins: [react(), tailwindcss(), serviceWorker(here) as never] }),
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
