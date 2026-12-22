import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { initI18n } from "@/i18n";
import { router } from "@/routes";
import "@/styles/globals.css";

// The language is ready before React mounts, so the first paint is in it. A prototype has no deployment default: English.
await initI18n("en-US");

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element '#root' not found");
}

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
