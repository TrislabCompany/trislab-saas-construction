// Module Construction: the construction sites and everything that happens on one: the site diary, the delivery notes
// (dobavnice) and the defects. Example data. A site keeps a `CustomerRef`, a diary entry the `WorkerRef`s and `AssetRef`s
// of the day; it follows their changes by events, and it creates a site when a quote is accepted.
import { on, publish } from "@/mocks/bus";
import type { AssetRef, CustomerRef, SiteRef, WorkerRef } from "@/mocks/contracts";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type SiteStatus = "todo" | "inProgress" | "handover" | "closed";
export const SITE_STATUSES: SiteStatus[] = ["todo", "inProgress", "handover", "closed"];
export type Site = SiteRef & {
  customer: CustomerRef | null;
  status: SiteStatus;
  startOn: string;
  endOn: string;
  /** The quote's project this site was made from, when it was. */
  projectId: string | null;
};

export type Weather = "sunny" | "cloudy" | "rain" | "snow";
export type DiaryEntry = {
  id: string;
  siteId: string;
  date: string;
  weather: Weather;
  temperature: number;
  workers: WorkerRef[];
  assets: AssetRef[];
  /** Hours each of the workers worked that day: HRM takes them as their hours. */
  hoursEach: number;
  work: string;
  issues: string;
  photos: number;
};

export type DeliveryLine = { id: string; description: string; quantity: number; unit: string };
export type Delivery = { id: string; siteId: string; number: string; supplier: string; date: string; lines: DeliveryLine[]; receivedBy: WorkerRef | null; note: string; photos: number };

export type DefectStatus = "open" | "fixing" | "fixed" | "confirmed";
export const DEFECT_STATUSES: DefectStatus[] = ["open", "fixing", "fixed", "confirmed"];
export type Severity = "minor" | "major" | "critical";
export type Defect = {
  id: string;
  siteId: string;
  title: string;
  description: string;
  severity: Severity;
  status: DefectStatus;
  photos: number;
  reportedBy: WorkerRef | null;
  assignee: WorkerRef | null;
  reportedOn: string;
  dueOn: string | null;
};

const day = today();
const luka: WorkerRef = { id: "w-luka", name: "Luka Kranjc", kind: "employee" };
const maja: WorkerRef = { id: "w-maja", name: "Maja Rupnik", kind: "employee" };
const dejan: WorkerRef = { id: "w-dejan", name: "Dejan Blatnik", kind: "employee" };
const nika: WorkerRef = { id: "w-nika", name: "Nika Šinkovec", kind: "student" };
const zorn: WorkerRef = { id: "w-zorn", name: "Krovstvo Zorn s.p.", kind: "subcontractor" };
const vidmar: WorkerRef = { id: "w-vidmar", name: "Elektro Vidmar d.o.o.", kind: "subcontractor" };
const scaffold: AssetRef = { id: "a-scaffold", name: "Facade scaffolding set" };
const van: AssetRef = { id: "a-van", name: "Van, white" };

const customer = (id: string, name: string, email: string, address: string): CustomerRef => ({ id, name, email, address });

const sites: Site[] = [
  { id: "mlinska-fasada", name: "Fasada, Mlinska 12", address: "Mlinska ulica 12, Vipava", customer: customer("c-mlinska", "Stanovanjska skupnost Mlinska 12", "mlinska12@example.com", "Mlinska ulica 12, Vipava"), status: "inProgress", startOn: addDays(day, -30), endOn: addDays(day, 45), projectId: "mlinska-fasada" },
  { id: "krusnik-pekarna", name: "Preureditev peči, Pekarna Krušnik", address: "Industrijska cona 3, Šempeter", customer: customer("c-krusnik", "Pekarna Krušnik d.o.o.", "krusnik@example.com", "Industrijska cona 3, Šempeter"), status: "todo", startOn: addDays(day, 10), endOn: addDays(day, 40), projectId: "krusnik-pekarna" },
  { id: "novak-dozidava", name: "Dozidava, hiša Novak", address: "Vrtna ulica 3, Renče", customer: customer("c-novak", "Peter Novak", "novak@example.com", "Vrtna ulica 3, Renče"), status: "handover", startOn: addDays(day, -120), endOn: addDays(day, -5), projectId: null },
  { id: "horvat-podstresje", name: "Ureditev podstrešja", address: "Trg svobode 5, Idrija", customer: customer("c-horvat", "Anja Horvat", "horvat@example.com", "Trg svobode 5, Idrija"), status: "closed", startOn: addDays(day, -150), endOn: addDays(day, -90), projectId: "horvat-podstresje" },
];

const diary: DiaryEntry[] = [
  { id: "d1", siteId: "mlinska-fasada", date: addDays(day, -1), weather: "cloudy", temperature: 6, workers: [luka, maja, dejan, nika], assets: [scaffold, van], hoursEach: 8, work: "Lepljenje izolacije na južni strani, 2. nadstropje. Oder postavljen do strehe.", issues: "Dobava lepila zamuja en dan.", photos: 3 },
  { id: "d2", siteId: "mlinska-fasada", date: addDays(day, -3), weather: "rain", temperature: 4, workers: [luka, maja, dejan], assets: [scaffold], hoursEach: 6, work: "Dež: delo samo pod nadstreškom, rezanje plošč in priprava robnih profilov.", issues: "", photos: 1 },
  { id: "d3", siteId: "mlinska-fasada", date: addDays(day, -4), weather: "sunny", temperature: 8, workers: [luka, maja, dejan, nika, zorn], assets: [scaffold, van], hoursEach: 8, work: "Montaža izolacije, severna stran, 1. nadstropje. Sanacija ometa pri vhodu končana.", issues: "", photos: 4 },
  { id: "d4", siteId: "krusnik-pekarna", date: addDays(day, -6), weather: "cloudy", temperature: 5, workers: [luka, vidmar], assets: [], hoursEach: 3, work: "Ogled stare peči, meritve in dogovor o rušenju z lastnikom.", issues: "Odpadni material je treba odpeljati pred začetkom.", photos: 2 },
];

const deliveries: Delivery[] = [
  { id: "dn1", siteId: "mlinska-fasada", number: "DN-2041", supplier: "Gradbeni material Vipava", date: addDays(day, -8), lines: [{ id: "l1", description: "Fasadna plošča EPS 12 cm", quantity: 320, unit: "m²" }, { id: "l2", description: "Lepilo za izolacijo, 25 kg", quantity: 40, unit: "kos" }], receivedBy: luka, note: "", photos: 1 },
  { id: "dn2", siteId: "mlinska-fasada", number: "DN-2077", supplier: "Gradbeni material Vipava", date: addDays(day, -2), lines: [{ id: "l1", description: "Robni profil, 12 cm", quantity: 90, unit: "m" }], receivedBy: maja, note: "Dve palete manjkata.", photos: 0 },
];

const defects: Defect[] = [
  { id: "df1", siteId: "novak-dozidava", title: "Crack in the plaster by the door", description: "Hairline crack from the corner of the door frame, 40 cm.", severity: "minor", status: "open", photos: 2, reportedBy: luka, assignee: maja, reportedOn: addDays(day, -4), dueOn: addDays(day, 6) },
  { id: "df2", siteId: "novak-dozidava", title: "Window does not close tightly", description: "The first-floor window leaves a gap at the top.", severity: "major", status: "fixing", photos: 1, reportedBy: luka, assignee: dejan, reportedOn: addDays(day, -6), dueOn: addDays(day, 2) },
  { id: "df3", siteId: "mlinska-fasada", title: "Uneven adhesive on the north wall", description: "", severity: "minor", status: "fixed", photos: 3, reportedBy: maja, assignee: dejan, reportedOn: addDays(day, -9), dueOn: null },
];

const store = createStore({ sites, diary, deliveries, defects });
export const useConstruction = store.use;
type State = ReturnType<typeof store.get>;

export const siteById = (state: State, id: string | null | undefined) => state.sites.find((s) => s.id === id);
export const siteRefOf = ({ id, name, address }: Site): SiteRef => ({ id, name, address });
/** The public query of the module: the sites a person can still work on, as snapshots. */
export const listSiteRefs = (): SiteRef[] => store.get().sites.filter((s) => s.status !== "closed").map(siteRefOf);

// ── sites ───────────────────────────────────────────────────────────────────────────────────────────────────────

export function saveSite(input: Omit<Site, "id" | "projectId"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("s-");
  const previous = state.sites.find((s) => s.id === id);
  const site: Site = { ...input, id, projectId: previous?.projectId ?? null };
  store.set({ ...state, sites: input.id ? state.sites.map((s) => (s.id === id ? site : s)) : [site, ...state.sites] });
  publish({ type: "site.changed", site: siteRefOf(site), customerId: site.customer?.id ?? null });
  return id;
}

export function setSiteStatus(id: string, status: SiteStatus) {
  const state = store.get();
  store.set({ ...state, sites: state.sites.map((s) => (s.id === id ? { ...s, status } : s)) });
  const site = state.sites.find((s) => s.id === id);
  if (status === "inProgress" && site?.projectId) publish({ type: "site.started", projectId: site.projectId });
}

// ── diary ───────────────────────────────────────────────────────────────────────────────────────────────────────

export function saveDiaryEntry(input: Omit<DiaryEntry, "id"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("d");
  const entry: DiaryEntry = { ...input, id };
  store.set({ ...state, diary: input.id ? state.diary.map((d) => (d.id === id ? entry : d)) : [entry, ...state.diary] });
  const site = siteById(store.get(), entry.siteId);
  if (site) publish({ type: "diary.saved", entryId: id, site: siteRefOf(site), date: entry.date, workers: entry.workers, hoursEach: entry.hoursEach });
  return id;
}

export function deleteDiaryEntry(id: string) {
  const state = store.get();
  store.set({ ...state, diary: state.diary.filter((d) => d.id !== id) });
  publish({ type: "diary.deleted", entryId: id });
}

// ── deliveries and defects ──────────────────────────────────────────────────────────────────────────────────────

export function saveDelivery(input: Omit<Delivery, "id"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("dn");
  const delivery: Delivery = { ...input, id };
  store.set({ ...state, deliveries: input.id ? state.deliveries.map((d) => (d.id === id ? delivery : d)) : [delivery, ...state.deliveries] });
  return id;
}

export function deleteDelivery(id: string) {
  const state = store.get();
  store.set({ ...state, deliveries: state.deliveries.filter((d) => d.id !== id) });
}

export function saveDefect(input: Omit<Defect, "id"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("df");
  const defect: Defect = { ...input, id };
  store.set({ ...state, defects: input.id ? state.defects.map((d) => (d.id === id ? defect : d)) : [defect, ...state.defects] });
  return id;
}

export function setDefectStatus(id: string, status: DefectStatus) {
  const state = store.get();
  store.set({ ...state, defects: state.defects.map((d) => (d.id === id ? { ...d, status } : d)) });
}

// ── what Construction follows ───────────────────────────────────────────────────────────────────────────────────

on("customer.changed", ({ customer: changed }) => {
  const state = store.get();
  store.set({ ...state, sites: state.sites.map((s) => (s.customer?.id === changed.id ? { ...s, customer: changed } : s)) });
});

const swapWorker = (list: WorkerRef[], worker: WorkerRef) => list.map((w) => (w.id === worker.id ? worker : w));
on("worker.changed", ({ worker }) => {
  const state = store.get();
  const swap = (w: WorkerRef | null) => (w?.id === worker.id ? worker : w);
  store.set({
    ...state,
    diary: state.diary.map((d) => ({ ...d, workers: swapWorker(d.workers, worker) })),
    deliveries: state.deliveries.map((d) => ({ ...d, receivedBy: swap(d.receivedBy) })),
    defects: state.defects.map((d) => ({ ...d, reportedBy: swap(d.reportedBy), assignee: swap(d.assignee) })),
  });
});

on("asset.changed", ({ asset }) => {
  const state = store.get();
  store.set({ ...state, diary: state.diary.map((d) => ({ ...d, assets: d.assets.map((a) => (a.id === asset.id ? asset : a)) })) });
});

/** An accepted quote becomes a site that waits to start: the customer, the address and the name come with it. */
on("quote.accepted", ({ quote, customer: from }) => {
  const state = store.get();
  if (state.sites.some((s) => s.projectId === quote.projectId)) return;
  const site: Site = { id: quote.projectId, name: quote.projectName, address: from?.address ?? "", customer: from, status: "todo", startOn: addDays(today(), 14), endOn: addDays(today(), 44), projectId: quote.projectId };
  store.set({ ...state, sites: [site, ...state.sites] });
  publish({ type: "site.changed", site: siteRefOf(site), customerId: from?.id ?? null });
});
