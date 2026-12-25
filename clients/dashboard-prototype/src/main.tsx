import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/App";
import { ConstructionKit } from "@/components/prototype-kit";
import { env, loadRuntimeConfig } from "@/env";
import { initI18n } from "@/i18n";
import { startPwa } from "@/lib/pwa";
import { startReading } from "@/lib/reading";
import { installMockApi } from "@/prototype/mock-api";
import "@/mocks";
import "@/lib/client-errors";
import "@/styles/globals.css";

// The dashboard's own entry, with one addition: the browser answers the calls the dashboard makes to its API
// (src/prototype/mock-api.ts), so the real shell, settings and notifications run with no backend.
installMockApi();
startReading();
startPwa();

await loadRuntimeConfig();
await initI18n(env.defaultLanguage);

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element '#root' not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <ConstructionKit>
      <App />
    </ConstructionKit>
  </StrictMode>,
);
