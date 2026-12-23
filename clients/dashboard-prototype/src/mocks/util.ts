// Dates and ids every mock module uses. Not a module of the product: it knows no data.
import { useSyncExternalStore } from "react";

const iso = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};
export const today = () => iso(new Date());
export const addDays = (date: string, days: number) => {
  const next = new Date(`${date}T12:00:00`);
  next.setDate(next.getDate() + days);
  return iso(next);
};
/** The Monday of the week `date` is in. */
export const weekStart = (date: string) => {
  const day = new Date(`${date}T12:00:00`).getDay();
  return addDays(date, -((day + 6) % 7));
};
/** Whole days from `from` to `to` (negative when `to` is earlier). */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86_400_000);

/** The key under which the prototype's sign-in keeps the worker who is signed in (src/prototype/access.ts writes it). */
export const WORKER_KEY = "tl.prototype.worker";
/** The worker whose hours, tasks and messages the pages show as "mine": the signed-in person's, else the site lead's. */
export function signedInWorker(): string {
  try {
    return localStorage.getItem(WORKER_KEY) ?? "w-luka";
  } catch {
    return "w-luka";
  }
}

let counter = 100;
export const newId = (prefix: string) => `${prefix}${++counter}`;

// The event log (src/prototype/activity.ts) learns of every change of a module's data here: one place, not one per module.
let changeListener: (() => void) | null = null;
export const onDataChange = (listener: () => void) => {
  changeListener = listener;
};
export const dataChanged = () => changeListener?.();

/** The small store each mock module owns: its state, a hook for a page, and a setter for its actions. */
export function createStore<S>(initial: S) {
  let state = initial;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    get: () => state,
    set(next: S) {
      state = next;
      for (const listener of listeners) listener();
      dataChanged();
    },
    use: (): S => useSyncExternalStore(subscribe, () => state),
  };
}
