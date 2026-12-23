// The service worker of the app. The build puts the version and the list of files in (vite.config.ts, `serviceWorker`),
// and writes it to /sw.js.
//
// What it keeps: the app itself (its page, scripts, styles, fonts, icons and texts), so it opens on a site with no
// signal. What it never keeps: anything under /api, /bff or /storage. Those are a firm's data, they are different for
// each person who signs in on the same phone, and a kept copy would outlive the sign-out.

const VERSION = "__VERSION__";
const FILES = __FILES__;
const CACHE = `construction-${VERSION}`;
const PAGE = "/index.html";
const NEVER = ["/api/", "/bff/", "/storage/"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith("construction-") && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

// The new version waits until the person says so (lib/pwa.ts): a reload would lose a half-written form.
self.addEventListener("message", (event) => {
  if (event.data === "activate") void self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || NEVER.some((p) => url.pathname.startsWith(p))) return;

  // A page: from the network, and the kept page when there is no signal or it is too weak to answer in three seconds.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request, { signal: AbortSignal.timeout(3000) });
        } catch {
          return (await kept(PAGE)) ?? Response.error();
        }
      })(),
    );
    return;
  }
  // The settings of the environment may change without a new build: the network first.
  if (url.pathname === "/config.json") {
    event.respondWith(fetch(request).catch(async () => (await kept(request)) ?? Response.error()));
    return;
  }
  // Everything else has its content in its name: the kept file is the right file.
  event.respondWith(kept(request).then((file) => file ?? fetch(request)));
});

// A server may answer with "Vary: Origin". The browser asks for a script with an Origin and the install step without one,
// so a strict match would find nothing and the app would not open offline.
function kept(request) {
  return caches.match(request, { ignoreVary: true });
}
