import { useSyncExternalStore } from "react";

// How a person reads the app: the size of the text and the strength of the contrast ("Sunlight"). Kept in the browser,
// because it belongs to the phone in the hand as much as to the person. index.html applies the stored choice before the
// first paint, with the same keys and attributes as here.

export const TEXT_SIZES = ["normal", "large", "largest"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];
/** "system" follows the device's own wish for more contrast (prefers-contrast). */
export type Contrast = "system" | "high" | "normal";
export type Reading = { text: TextSize; contrast: Contrast };

const KEY = "tl.reading.v1";
const DEFAULT: Reading = { text: "normal", contrast: "system" };
const MORE = "(prefers-contrast: more)";

function load(): Reading {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Reading> | null;
    return {
      text: TEXT_SIZES.find((s) => s === stored?.text) ?? DEFAULT.text,
      contrast: stored?.contrast === "high" || stored?.contrast === "normal" ? stored.contrast : DEFAULT.contrast,
    };
  } catch {
    return DEFAULT;
  }
}

let reading = load();
const listeners = new Set<() => void>();

function apply() {
  const root = document.documentElement;
  root.dataset.text = reading.text;
  root.classList.toggle("contrast-high", isHighContrast(reading));
}

export const isHighContrast = (r: Reading) => r.contrast === "high" || (r.contrast === "system" && window.matchMedia(MORE).matches);

export function setReading(next: Partial<Reading>) {
  reading = { ...reading, ...next };
  apply();
  try {
    localStorage.setItem(KEY, JSON.stringify(reading));
  } catch {
    // The choice then lasts until the page is closed.
  }
  for (const l of listeners) l();
}

/** Applies the stored choice and follows the device while the person has made none. Called once, at start. */
export function startReading() {
  apply();
  window.matchMedia(MORE).addEventListener("change", () => {
    apply();
    for (const l of listeners) l();
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useReading = (): Reading => useSyncExternalStore(subscribe, () => reading, () => reading);
