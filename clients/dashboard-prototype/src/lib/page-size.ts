import { useSyncExternalStore } from "react";

// How many rows a list or a table shows on one page. Ten at a desk and five on a phone, until the person chooses their
// own number (Settings, Appearance, "Rows per page"): each of the two is a choice of its own, because a phone screen
// holds far fewer rows than a monitor. Kept in the browser, like the other personal choices of the prototype.

export type PageSizes = { desktop: number; phone: number };
export const DEFAULT_PAGE_SIZES: PageSizes = { desktop: 10, phone: 5 };
export const PAGE_SIZE_LIMITS = { min: 1, max: 100 } as const;

const KEY = "tl.prototype.page-size.v1";
const clamp = (n: number) => Math.min(PAGE_SIZE_LIMITS.max, Math.max(PAGE_SIZE_LIMITS.min, Math.round(n)));

function load(): PageSizes {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<PageSizes> | null;
    return {
      desktop: Number.isFinite(stored?.desktop) ? clamp(stored!.desktop!) : DEFAULT_PAGE_SIZES.desktop,
      phone: Number.isFinite(stored?.phone) ? clamp(stored!.phone!) : DEFAULT_PAGE_SIZES.phone,
    };
  } catch {
    return DEFAULT_PAGE_SIZES;
  }
}

let sizes = load();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Saves the person's own numbers (each between 1 and 100); a field left empty goes back to its default. */
export function setPageSizes(next: Partial<Record<keyof PageSizes, number | null>>) {
  sizes = {
    desktop: next.desktop === undefined ? sizes.desktop : next.desktop === null ? DEFAULT_PAGE_SIZES.desktop : clamp(next.desktop),
    phone: next.phone === undefined ? sizes.phone : next.phone === null ? DEFAULT_PAGE_SIZES.phone : clamp(next.phone),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(sizes));
  } catch {
    // The choice then lasts until the page is closed.
  }
  for (const l of listeners) l();
}

const PHONE = "(max-width: 639px)";
const subscribePhone = (l: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", l);
  return () => query.removeEventListener("change", l);
};
const isPhone = () => window.matchMedia(PHONE).matches;

/** The two numbers the person has chosen. */
export const usePageSizes = (): PageSizes => useSyncExternalStore(subscribe, () => sizes, () => sizes);

/** Whether the screen is as narrow as a phone (under Tailwind's `sm`). */
export const useIsPhone = (): boolean => useSyncExternalStore(subscribePhone, isPhone, () => false);

/** The rows per page on this screen: the phone's number on a narrow screen, the desk's on a wide one. */
export function usePageSize(): number {
  const chosen = usePageSizes();
  const phone = useIsPhone();
  return phone ? chosen.phone : chosen.desktop;
}
