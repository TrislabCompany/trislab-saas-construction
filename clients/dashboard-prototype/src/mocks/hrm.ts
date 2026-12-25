// Module HRM: the people who work for the firm (employees, subcontractors, students) and their hours. Example data
// (invented names). The hours of a person come from three places, and each entry says which: the site diary (an event
// of the Construction module), the schedule, or typed by hand. It keeps a `SiteRef` per entry and nothing more of a site.
import { on } from "@/mocks/bus";
import { publish } from "@/mocks/bus";
import type { SiteRef, WorkerKind, WorkerRef } from "@/mocks/contracts";
import type { Expiry } from "@/lib/expiry";
import { SITE, WORKER, hoursSeed, type WorkerKey } from "@/mocks/scenario";
import { addDays, createStore, newId, signedInWorker, today, weekStart } from "@/mocks/util";

/** What can run out on a person: a work visa, a residence permit, the medical check, the safety training. */
export type PersonExpiry = "workVisa" | "residencePermit" | "medical" | "safetyTraining";
export const PERSON_EXPIRIES: PersonExpiry[] = ["workVisa", "residencePermit", "medical", "safetyTraining"];

/** A message of the director to everyone, with who has read it. */
export type Announcement = { id: string; title: string; body: string; postedOn: string; author: string; readBy: string[] };

export type Worker = WorkerRef & {
  /** The dates that run out; a person from abroad has a work visa, the owner is reminded before it ends. */
  expiries: Expiry[];
  /** The trade or the job: "site lead", "electrician". */
  role: string;
  /** A subcontractor's company, or the school or agency of a student. Empty for an employee. */
  organisation: string;
  phone: string;
  email: string;
  active: boolean;
};
export type HourSource = "diary" | "manual" | "schedule";
export type HourEntry = { id: string; workerId: string; site: SiteRef; date: string; hours: number; source: HourSource; sourceId: string | null };

/** The person who is signed in to the prototype: the hours page shows their week. A sign-in as someone else reloads. */
export const ME = signedInWorker();

const dated = (kind: PersonExpiry, inDays: number, remindDays: number[]): Expiry => ({ id: newId("x"), kind, on: addDays(today(), inDays), remindDays });
// Who has a date that runs out: a work visa of an employee from abroad, a safety training, a medical check.
const EXPIRIES: Record<string, Expiry[]> = {
  "w-dejan": [dated("workVisa", 38, [60, 30, 7]), dated("medical", 210, [30])],
  "w-luka": [dated("safetyTraining", 25, [30, 7])],
  "w-maja": [dated("medical", 160, [30])],
  "w-bojan": [dated("medical", 95, [30]), dated("safetyTraining", 140, [30, 7])],
  "w-nika": [dated("medical", 120, [30])],
};

const person = (key: WorkerKey, role: string, organisation: string, phone: string, email: string, active = true): Omit<Worker, "expiries"> => ({ ...WORKER[key], role, organisation, phone, email, active });
const workersBase: Omit<Worker, "expiries">[] = [
  person("luka", "Vodja gradbišč", "", "041 000 201", "luka@example.com"),
  person("maja", "Zidarka", "", "041 000 202", "maja@example.com"),
  person("dejan", "Fasader", "", "041 000 203", "dejan@example.com"),
  person("bojan", "Zidar", "", "041 000 204", "bojan@example.com"),
  person("vidmar", "Elektroinštalater", "Elektro Vidmar d.o.o.", "041 000 301", "vidmar@example.com"),
  person("zorn", "Krovec in kleparstvo", "Krovstvo Zorn s.p.", "041 000 302", "zorn@example.com"),
  person("nika", "Pomočnica", "Študentski servis Nova Gorica", "041 000 401", "nika@example.com"),
  person("tim", "Pomočnik", "Študentski servis Nova Gorica", "041 000 402", "tim@example.com"),
];
const workers: Worker[] = workersBase.map((w) => ({ ...w, expiries: EXPIRIES[w.id] ?? [] }));

/** The director has no account in the prototype: his messages carry only his role. */
const DIRECTOR = "Direktor";
const announcements: Announcement[] = [
  { id: "an1", title: "Nova varnostna navodila", body: "Nova varnostna navodila veljajo na vseh gradbiščih. Preberite jih med datotekami podjetja in podpišite list pri vodji gradbišča.", postedOn: addDays(today(), -6), author: DIRECTOR, readBy: ["w-maja", "w-dejan"] },
  { id: "an2", title: "Zimski delovni čas", body: "Od prihodnjega tedna se delo začne ob sedmih in konča ob treh popoldne. Kombiji odpeljejo z dvorišča ob pol sedmih.", postedOn: addDays(today(), -1), author: DIRECTOR, readBy: [] },
];

/** The hours of the last weeks, from what the diary and the plan say (the scenario of the demo). */
function seedHours(): HourEntry[] {
  return hoursSeed().map((h) => ({ id: h.id, workerId: WORKER[h.worker].id, site: SITE[h.site], date: h.date, hours: h.hours, source: h.source, sourceId: h.sourceId }));
}

type State = { workers: Worker[]; hours: HourEntry[]; submittedWeeks: string[]; extraSites: SiteRef[]; announcements: Announcement[] };
/** A handed-in week is the person and the Monday of the week: `${workerId}|${week}`. */
export const weekKey = (workerId: string, week: string) => `${workerId}|${week}`;
const store = createStore<State>({ workers, hours: seedHours(), submittedWeeks: [weekKey(ME, weekStart(addDays(today(), -7)))], extraSites: [], announcements });
export const useHrm = store.use;

export const refOf = ({ id, name, kind }: Worker): WorkerRef => ({ id, name, kind });
export const listWorkerRefs = (kinds?: WorkerKind[]): WorkerRef[] =>
  store.get().workers.filter((w) => w.active && (!kinds || kinds.includes(w.kind))).map(refOf);
export const workerById = (state: State, id: string | undefined) => state.workers.find((w) => w.id === id);
export const hoursOfWorker = (state: State, workerId: string) => state.hours.filter((h) => h.workerId === workerId);
export const hoursOfSite = (state: State, siteId: string) => state.hours.filter((h) => h.site.id === siteId);

export function saveWorker(input: Omit<Worker, "id"> & { id?: string }): string {
  const id = input.id ?? newId("w-");
  const worker: Worker = { ...input, id };
  const state = store.get();
  store.set({ ...state, workers: input.id ? state.workers.map((w) => (w.id === id ? worker : w)) : [worker, ...state.workers] });
  publish({ type: "worker.changed", worker: refOf(worker) });
  return id;
}

/** A person's hours of one day on one site, typed by hand: it replaces what was there for that site and day. */
export function setHours(workerId: string, site: SiteRef, date: string, value: number) {
  const state = store.get();
  const rest = state.hours.filter((h) => !(h.workerId === workerId && h.site.id === site.id && h.date === date));
  store.set({ ...state, hours: value > 0 ? [...rest, { id: newId("h"), workerId, site, date, hours: value, source: "manual", sourceId: null }] : rest });
}

export function addHoursSite(site: SiteRef) {
  const state = store.get();
  if (!state.extraSites.some((s) => s.id === site.id)) store.set({ ...state, extraSites: [...state.extraSites, site] });
}

export function copyWeek(workerId: string, from: string, to: string) {
  const state = store.get();
  const shift = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
  const copied = state.hours.filter((h) => h.workerId === workerId && h.date >= from && h.date < addDays(from, 7));
  const kept = state.hours.filter((h) => h.workerId !== workerId || h.date < to || h.date >= addDays(to, 7));
  store.set({ ...state, hours: [...kept, ...copied.map((h) => ({ ...h, id: newId("h"), date: addDays(h.date, shift), source: "manual" as const, sourceId: null }))] });
}

export function submitWeek(workerId: string, week: string) {
  const state = store.get();
  const key = weekKey(workerId, week);
  if (!state.submittedWeeks.includes(key)) store.set({ ...state, submittedWeeks: [...state.submittedWeeks, key] });
}

export function reopenWeek(workerId: string, week: string) {
  const state = store.get();
  store.set({ ...state, submittedWeeks: state.submittedWeeks.filter((w) => w !== weekKey(workerId, week)) });
}

export function postAnnouncement(input: { title: string; body: string }) {
  const state = store.get();
  store.set({ ...state, announcements: [{ id: newId("an"), title: input.title, body: input.body, postedOn: today(), author: DIRECTOR, readBy: [] }, ...state.announcements] });
}

/** A person has read an announcement; it is recorded once. */
export function markRead(id: string, workerId: string) {
  const state = store.get();
  store.set({ ...state, announcements: state.announcements.map((a) => (a.id === id && !a.readBy.includes(workerId) ? { ...a, readBy: [...a.readBy, workerId] } : a)) });
}

/** The hours of everyone, entered by the person, written by the diary or planned by the schedule. */
export const allHours = (state: State) => state.hours;

// ── what HRM follows ────────────────────────────────────────────────────────────────────────────────────────────

on("site.changed", ({ site }) => {
  const state = store.get();
  store.set({ ...state, hours: state.hours.map((h) => (h.site.id === site.id ? { ...h, site } : h)), extraSites: state.extraSites.map((s) => (s.id === site.id ? site : s)) });
});

/** The diary says who worked on a day: each of them gets those hours on that site, replacing the diary's earlier ones. */
on("diary.saved", ({ entryId, site, date, workers: crew, hoursEach }) => {
  const state = store.get();
  const rest = state.hours.filter((h) => h.sourceId !== entryId);
  const made = crew.map((w): HourEntry => ({ id: newId("h"), workerId: w.id, site, date, hours: hoursEach, source: "diary", sourceId: entryId }));
  store.set({ ...state, hours: [...rest, ...made] });
});

on("diary.deleted", ({ entryId }) => {
  const state = store.get();
  store.set({ ...state, hours: state.hours.filter((h) => h.sourceId !== entryId) });
});
