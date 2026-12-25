import { useSyncExternalStore } from "react";

// The app on the phone's home screen (a PWA): it installs, opens without a connection (pwa/service-worker.js) and says
// when a newer version is ready. The service worker is made by the build (pwa/vite-plugin.ts), so none of this runs in the
// dev server.

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export type PwaState = {
  online: boolean;
  /** The browser can show its own install question now. */
  canInstall: boolean;
  /** The app runs from the home screen already. */
  installed: boolean;
  /** Safari on an iPhone or iPad has no install question: the person is told where the button is. */
  isApple: boolean;
  /** A newer version is loaded and waits for the person. */
  updateReady: boolean;
};

const standalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

let state: PwaState = {
  online: navigator.onLine,
  canInstall: false,
  installed: standalone(),
  isApple: /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1),
  updateReady: false,
};
let installEvent: InstallEvent | null = null;
let waiting: ServiceWorker | null = null;

const listeners = new Set<() => void>();
function set(patch: Partial<PwaState>) {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const usePwa = (): PwaState => useSyncExternalStore(subscribe, () => state, () => state);

/** Shows the browser's install question. */
export async function install() {
  if (!installEvent) return;
  await installEvent.prompt();
  const { outcome } = await installEvent.userChoice;
  installEvent = null;
  set({ canInstall: false, installed: outcome === "accepted" });
}

/** Changes to the version that waits. Never by itself: a reload would throw away a half-written form. */
export function update() {
  waiting?.postMessage("activate");
}

/** Listens to the browser and registers the service worker. Called once, at start. */
export function startPwa() {
  window.addEventListener("online", () => set({ online: true }));
  window.addEventListener("offline", () => set({ online: false }));
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installEvent = event as InstallEvent;
    set({ canInstall: true });
  });
  window.addEventListener("appinstalled", () => set({ canInstall: false, installed: true }));

  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const hadWorker = navigator.serviceWorker.controller !== null;
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    // The first worker takes the page over quietly; only a change of version loads the page again.
    if (!hadWorker || reloading) return;
    reloading = true;
    window.location.reload();
  });
  void navigator.serviceWorker.register("/sw.js").then(
    (registration: ServiceWorkerRegistration | undefined) => {
      // A browser set to block service workers can answer with no registration instead of an error.
      if (!registration) return;
      const ready = (worker: ServiceWorker | null) => {
        if (!worker || !navigator.serviceWorker.controller) return;
        waiting = worker;
        set({ updateReady: true });
      };
      ready(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const next = registration.installing;
        next?.addEventListener("statechange", () => {
          if (next.state === "installed") ready(next);
        });
      });
      // A phone keeps the app open for days: look for a new version when the person comes back to it.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && navigator.onLine) void registration.update().catch(() => undefined);
      });
    },
    (error: unknown) => console.warn("[pwa] the service worker did not start; the app works, but not offline.", error),
  );
}
