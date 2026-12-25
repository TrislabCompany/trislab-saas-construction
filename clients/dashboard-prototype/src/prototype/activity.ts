// What the event log learns by watching the app, so no page has to remember to write to it: a person saved something in a
// module (every module's data goes through one store, mocks/util.ts) and a person opened a page that shows personal data.
import { featureOf, isPersonalPath } from "@/lib/permissions";
import { onDataChange } from "@/mocks/util";
import { record } from "@/prototype/audit";

let started = false;
let lastInput = 0;
let lastChange = { key: "", at: 0 };
const opened = new Map<string, number>();

/** Starts watching. Safe to call again. */
export function startActivityLog() {
  if (started) return;
  started = true;
  // A change counts as the person's own only when they just pressed or typed something: the example data moving by
  // itself (a clock, a seed) is not an action of anyone.
  for (const type of ["pointerdown", "keydown"] as const) window.addEventListener(type, () => (lastInput = Date.now()), true);
  onDataChange(() => {
    if (Date.now() - lastInput > 2500) return;
    const path = window.location.pathname;
    const where = featureOf(path);
    if (!where) return;
    const key = `${where.module}/${where.feature}`;
    // One save changes several stores at once: the same place within a few seconds is one line.
    if (lastChange.key === key && Date.now() - lastChange.at < 4000) return;
    lastChange = { key, at: Date.now() };
    record({ action: "changed", module: where.module, feature: where.feature, personal: isPersonalPath(path) });
  });
}

/** A person opened a page: when it shows personal data, that is a line of the data-protection record (once per 10 minutes). */
export function logPageOpened(path: string, personId: string) {
  if (!isPersonalPath(path)) return;
  // The people page of the Identity module is the business feature "users" of the permission tree.
  const where = path.startsWith("/identity/users") ? { module: "business", feature: "users" } : featureOf(path);
  if (!where) return;
  const key = `${personId}|${where.module}/${where.feature}`;
  const now = Date.now();
  if (now - (opened.get(key) ?? 0) < 600_000) return;
  opened.set(key, now);
  record({ action: "viewed", module: where.module, feature: where.feature, personal: true });
}
