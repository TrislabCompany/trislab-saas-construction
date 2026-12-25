import type { Plugin } from "vite";
import path from "node:path";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// The service worker (service-worker.js) needs the names of the files this build made, so that the app opens with no
// signal. It is written after them, with a version that changes when any of them does. `root` is the app that is built;
// the prototype builds with the same worker.
export function serviceWorker(root: string): Plugin {
  // Every script, style and icon, and the two font files the app's languages need: not the italics, the older .woff
  // copies or the Cyrillic, Greek and Vietnamese subsets, which a browser asks for only when a text uses them.
  const kept = (name: string) => /\.(js|css|svg|png|webmanifest)$/.test(name) || /atkinson[^/]*-(latin|latin-ext)-wght-normal[^/]*\.woff2$/.test(name);
  const source = path.resolve(import.meta.dirname, "service-worker.js");
  return {
    name: "service-worker",
    apply: "build",
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter(kept);
      // config.json is kept too but not read here: the image is built without it (the web app writes it when it runs),
      // and the worker asks the network for it first, so it needs no version.
      const fixed = ["index.html", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png"];
      const hash = createHash("sha256").update(readFileSync(source));
      for (const name of built.sort()) hash.update(name);
      for (const name of fixed) hash.update(readFileSync(path.resolve(root, name === "index.html" ? name : `public/${name}`)));
      const files = [...new Set([...fixed, "config.json", ...built])].map((name) => `/${name}`);
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: readFileSync(source, "utf8")
          .replace("__VERSION__", hash.digest("hex").slice(0, 12))
          .replace("__FILES__", JSON.stringify(files)),
      });
    },
  };
}
