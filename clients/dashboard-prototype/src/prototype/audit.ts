// The event log of the tenant: who did what, and when. It is the record the owner reads for control and for the data
// protection rules (GDPR): every sign-in, every change of people and permissions, every change of data in a module and
// every opening of a page that shows personal data is one line, and the log is never edited from the pages.
// Kept in the browser like the rest of the prototype; the example lines before today are invented.
import { useSyncExternalStore } from "react";

export type AuditEntry = {
  id: string;
  at: string;
  actorId: string;
  actorName: string;
  /** What happened: a key of `audit.action.*` in the `access` texts. */
  action: string;
  /** The module (`quotes`, `hrm`, `business`) and the feature (`projects`) it happened in, when there is one. */
  module?: string;
  feature?: string;
  /** What it happened to: a person, a role, a quote. A name, not an id. */
  target?: string;
  /** Personal data was shown, changed or sent: these lines are the data-protection record. */
  personal: boolean;
};

const KEY = "tl.prototype.audit.v1";
const LIMIT = 600;
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

const PEOPLE: Record<string, string> = {
  "u-luka": "Luka Kranjc",
  "u-maja": "Maja Rupnik",
  "u-dejan": "Dejan Jovanović",
  "u-bojan": "Bojan Hribar",
  "u-nika": "Nika Šinkovec",
  "u-tim": "Tim Ažman",
  "u-tina": "Tina Zupančič",
};

type Seed = [hoursAgo: number, actor: keyof typeof PEOPLE, action: string, module: string | undefined, feature: string | undefined, target: string | undefined, personal?: boolean];

// A month of an ordinary small firm.
const SEED: Seed[] = [
  [2, "u-luka", "signIn", undefined, undefined, undefined],
  [3, "u-tina", "signIn", undefined, undefined, undefined],
  [3, "u-tina", "invoiceIssued", "finance", "invoices", "Račun 2026-0008"],
  [5, "u-maja", "viewed", "hrm", "timesheets", undefined, true],
  [6, "u-maja", "hoursApproved", "hrm", "timesheets", "Dejan Jovanović, teden 51", true],
  [7, "u-dejan", "diaryEntry", "construction", "diary", "Gradbišče Stanovanjska hiša Bled"],
  [4, "u-bojan", "accessDenied", "finance", "cashflow", "/finance/cashflow?site=mlinska-fasada"],
  [9, "u-maja", "signIn", undefined, undefined, undefined],
  [20, "u-luka", "quoteSent", "quotes", "projects", "Ponudba za preureditev kopalnice"],
  [21, "u-luka", "viewedPrices", "quotes", "projects", "Ponudba za preureditev kopalnice"],
  [26, "u-tina", "payrollExported", "hrm", "payroll", "November 2026", true],
  [27, "u-tina", "viewed", "hrm", "payroll", undefined, true],
  [30, "u-luka", "leaveApproved", "hrm", "leave", "Nika Šinkovec, 4 dni", true],
  [46, "u-luka", "roleChanged", "business", "roles", "Vloga Vodja gradbišč"],
  [47, "u-luka", "groupMemberAdded", "business", "groups", "Maja Rupnik v skupino Vodje gradbišč", true],
  [52, "u-maja", "siteCreated", "construction", "sites", "Adaptacija strehe, Kranj"],
  [70, "u-tina", "viewed", "crm", "customers", undefined, true],
  [71, "u-tina", "customerChanged", "crm", "customers", "Novak d.o.o.", true],
  [96, "u-luka", "userInvited", "business", "users", "Tim Ažman", true],
  [97, "u-tim", "signIn", undefined, undefined, undefined],
  [120, "u-maja", "defectOpened", "construction", "defects", "Razpoka v ometu, 2. nadstropje"],
  [144, "u-luka", "dataExported", "business", "gdpr", "Nika Šinkovec", true],
  [170, "u-luka", "auditExported", "business", "audit", undefined],
  [200, "u-bojan", "hoursEntered", "hrm", "hours", "Teden 49", true],
  [240, "u-tina", "invoiceIssued", "finance", "invoices", "Račun 2026-0007"],
  [300, "u-luka", "settingsChanged", "quotes", "settings", "Privzeti DDV"],
  [336, "u-maja", "signIn", undefined, undefined, undefined],
  [410, "u-luka", "userDeactivated", "business", "users", "Nekdanji študent", true],
  [480, "u-tina", "viewed", "hrm", "employees", undefined, true],
  [560, "u-luka", "roleCreated", "business", "roles", "Pisarna in računovodstvo"],
  [640, "u-luka", "signIn", undefined, undefined, undefined],
];

function seedEntries(): AuditEntry[] {
  return SEED.map(([h, actor, action, module, feature, target, personal], i) => ({
    id: `seed-${i}`,
    at: hoursAgo(h),
    actorId: actor,
    actorName: PEOPLE[actor] ?? actor,
    action,
    module,
    feature,
    target,
    personal: personal === true,
  }));
}

function load(): AuditEntry[] {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as AuditEntry[] | null;
    if (Array.isArray(stored) && stored.every((e) => e && typeof e.id === "string" && typeof e.at === "string")) return stored;
  } catch {
    // A blocked or damaged storage: the example lines start again.
  }
  return seedEntries();
}

let log = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    // The log then lasts until the page is closed.
  }
}

let currentActor: () => { id: string; name: string } = () => ({ id: "system", name: "Sistem" });
/** The signed-in person, as the log names them; set once by the access store. */
export function setAuditActor(fn: () => { id: string; name: string }) {
  currentActor = fn;
}

let counter = 0;
/** Writes one line to the log, with the signed-in person as the actor unless `actor` says otherwise. */
export function record(entry: Omit<AuditEntry, "id" | "at" | "actorId" | "actorName" | "personal"> & { personal?: boolean; actor?: { id: string; name: string } }) {
  const who = entry.actor ?? currentActor();
  const line: AuditEntry = {
    id: `e-${Date.now().toString(36)}-${(counter++).toString(36)}`,
    at: new Date().toISOString(),
    actorId: who.id,
    actorName: who.name,
    action: entry.action,
    module: entry.module,
    feature: entry.feature,
    target: entry.target,
    personal: entry.personal === true,
  };
  log = [line, ...log].slice(0, LIMIT);
  persist();
  for (const l of listeners) l();
}

export const auditEntries = () => log;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The log, newest first, as a React value that follows new lines. */
export function useAudit(): AuditEntry[] {
  return useSyncExternalStore(subscribe, auditEntries, auditEntries);
}
