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
export type Delivery = {
  id: string;
  siteId: string;
  number: string;
  supplier: string;
  date: string;
  lines: DeliveryLine[];
  receivedBy: WorkerRef | null;
  note: string;
  photos: number;
  /** What the delivery costs, without VAT. Paying it is an expense of the site. */
  amount: number;
  paidOn: string | null;
};
/** One item of the book of measured quantities (obračun količin): what the contract says, what is built so far, and what an
 * invoice has already asked for. What is built and not yet invoiced is the next interim invoice. */
export type Measure = { id: string; siteId: string; description: string; unit: string; unitPrice: number; contractQty: number; measuredQty: number; invoicedQty: number };
/** What Finance told this module of a paid invoice: money in for the site of the project. Not the invoice. */
export type Income = { invoiceId: string; projectId: string; number: string; net: number; paidOn: string };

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
  { id: "novak-dozidava", name: "Dozidava, hiša Novak", address: "Vrtna ulica 3, Renče", customer: customer("c-novak", "Peter Novak", "novak@example.com", "Vrtna ulica 3, Renče"), status: "handover", startOn: addDays(day, -210), endOn: addDays(day, -5), projectId: "novak-dozidava" },
  { id: "horvat-podstresje", name: "Ureditev podstrešja", address: "Trg svobode 5, Idrija", customer: customer("c-horvat", "Anja Horvat", "horvat@example.com", "Trg svobode 5, Idrija"), status: "closed", startOn: addDays(day, -150), endOn: addDays(day, -90), projectId: "horvat-podstresje" },
];

const diary: DiaryEntry[] = [
  { id: "d1", siteId: "mlinska-fasada", date: addDays(day, -1), weather: "cloudy", temperature: 6, workers: [luka, maja, dejan, nika], assets: [scaffold, van], hoursEach: 8, work: "Lepljenje izolacije na južni strani, 2. nadstropje. Oder postavljen do strehe.", issues: "Dobava lepila zamuja en dan.", photos: 3 },
  { id: "d2", siteId: "mlinska-fasada", date: addDays(day, -3), weather: "rain", temperature: 4, workers: [luka, maja, dejan], assets: [scaffold], hoursEach: 6, work: "Dež: delo samo pod nadstreškom, rezanje plošč in priprava robnih profilov.", issues: "", photos: 1 },
  { id: "d3", siteId: "mlinska-fasada", date: addDays(day, -4), weather: "sunny", temperature: 8, workers: [luka, maja, dejan, nika, zorn], assets: [scaffold, van], hoursEach: 8, work: "Montaža izolacije, severna stran, 1. nadstropje. Sanacija ometa pri vhodu končana.", issues: "", photos: 4 },
  { id: "d4", siteId: "krusnik-pekarna", date: addDays(day, -6), weather: "cloudy", temperature: 5, workers: [luka, vidmar], assets: [], hoursEach: 3, work: "Ogled stare peči, meritve in dogovor o rušenju z lastnikom.", issues: "Odpadni material je treba odpeljati pred začetkom.", photos: 2 },
];

const delivery = (id: string, siteId: string, number: string, supplier: string, ago: number, amount: number, paidAgo: number | null, text: string, unit = "kos", quantity = 1): Delivery => ({
  id, siteId, number, supplier, date: addDays(day, -ago), amount, paidOn: paidAgo === null ? null : addDays(day, -paidAgo), lines: [{ id: `${id}-l1`, description: text, quantity, unit }], receivedBy: luka, note: "", photos: 0,
});
// The paid ones match what Finance holds as expenses (the ids are the same).
const deliveries: Delivery[] = [
  { id: "dn1", siteId: "mlinska-fasada", number: "DN-2041", supplier: "Gradbeni material Vipava", date: addDays(day, -8), lines: [{ id: "l1", description: "Fasadna plošča EPS 12 cm", quantity: 320, unit: "m²" }, { id: "l2", description: "Lepilo za izolacijo, 25 kg", quantity: 40, unit: "kos" }], receivedBy: luka, note: "", photos: 1, amount: 6120, paidOn: addDays(day, -2) },
  { id: "dn2", siteId: "mlinska-fasada", number: "DN-2077", supplier: "Gradbeni material Vipava", date: addDays(day, -2), lines: [{ id: "l1", description: "Robni profil, 12 cm", quantity: 90, unit: "m" }], receivedBy: maja, note: "Dve palete manjkata.", photos: 0, amount: 940, paidOn: null },
  delivery("dn3", "novak-dozidava", "DN-1788", "Gradbeni material Vipava", 156, 4350, 150, "Opeka, paleta", "pal", 12),
  delivery("dn4", "novak-dozidava", "SK-311", "Strešna kritina Idrija", 108, 3900, 102, "Strešna kritina", "m²", 140),
  delivery("dn5", "novak-dozidava", "DN-1902", "Gradbeni material Vipava", 66, 2780, 61, "Omet in lepilo", "kos", 90),
  delivery("dn6", "novak-dozidava", "OV-077", "Okna in vrata Ajdovščina", 33, 5200, 27, "Okna 120×140", "kos", 6),
];

// The paid invoices of the projects whose sites are here (the ids are Finance's invoices).
const income: Income[] = [
  { invoiceId: "i1", projectId: "horvat-podstresje", number: "2026-0007", net: 6796.8, paidOn: addDays(day, -70) },
  { invoiceId: "i3", projectId: "novak-dozidava", number: "2026-0005", net: 12480, paidOn: addDays(day, -190) },
  { invoiceId: "i4", projectId: "novak-dozidava", number: "2026-0006", net: 9360, paidOn: addDays(day, -118) },
  { invoiceId: "i5", projectId: "novak-dozidava", number: "2026-0009", net: 9360, paidOn: addDays(day, -33) },
];

const defects: Defect[] = [
  { id: "df1", siteId: "novak-dozidava", title: "Crack in the plaster by the door", description: "Hairline crack from the corner of the door frame, 40 cm.", severity: "minor", status: "open", photos: 2, reportedBy: luka, assignee: maja, reportedOn: addDays(day, -4), dueOn: addDays(day, 6) },
  { id: "df2", siteId: "novak-dozidava", title: "Window does not close tightly", description: "The first-floor window leaves a gap at the top.", severity: "major", status: "fixing", photos: 1, reportedBy: luka, assignee: dejan, reportedOn: addDays(day, -6), dueOn: addDays(day, 2) },
  { id: "df3", siteId: "mlinska-fasada", title: "Uneven adhesive on the north wall", description: "", severity: "minor", status: "fixed", photos: 3, reportedBy: maja, assignee: dejan, reportedOn: addDays(day, -9), dueOn: null },
];

const measure = (siteId: string, description: string, unit: string, unitPrice: number, contractQty: number, measuredQty: number, invoicedQty: number): Measure => ({ id: newId("ms"), siteId, description, unit, unitPrice, contractQty, measuredQty, invoicedQty });
const measures: Measure[] = [
  measure("mlinska-fasada", "Scaffolding of the facade", "m²", 6.2, 1450, 1450, 1450),
  measure("mlinska-fasada", "Plaster repair", "m²", 24, 180, 180, 120),
  measure("mlinska-fasada", "Insulation EPS 12 cm, glued and doweled", "m²", 38.5, 1450, 620, 300),
  measure("mlinska-fasada", "Facade plaster and paint", "m²", 29, 1450, 0, 0),
  measure("krusnik-pekarna", "Demolition of the old oven", "kos", 3200, 1, 0, 0),
];

/** The first page of the construction diary (*uvodni list*), as the official form has it: the building as the permit names it,
 * the investor, the contractor and the people responsible, and the project the permit was given for. The investor is the
 * site's customer; the rest is written once, when the diary is opened. */
export type Intro = {
  /** 1. What the building is for (by its purpose), where it is built, and what kind of building it is. */
  purpose: string;
  place: string;
  buildKind: string;
  /** 3. The contractor: name and seat; the person responsible for the works; the site manager; the leads of single works. */
  contractor: string;
  workLead: string;
  siteManager: string;
  partLeads: string;
  /** 4. The design for the building permit: the designer, the number, the place and date, the lead designer. */
  design: string;
};
const intros: Record<string, Intro> = {
  "mlinska-fasada": {
    purpose: "Residential building with 12 flats",
    place: "Mlinska ulica 12, Vipava",
    buildKind: "Renovation of the facade, thermal insulation",
    contractor: "Example Construction d.o.o., Vipava",
    workLead: "Luka Kranjc, construction technician",
    siteManager: "Luka Kranjc",
    partLeads: "Facade works: Dejan Blatnik\nScaffolding: Dejan Blatnik",
    design: "Architect Zala, project 24-117, Vipava, 2026, lead designer Zala",
  },
};

const store = createStore({ sites, diary, deliveries, defects, income, measures, intros });
export const useConstruction = store.use;
type State = ReturnType<typeof store.get>;

export const emptyIntro: Intro = { purpose: "", place: "", buildKind: "", contractor: "", workLead: "", siteManager: "", partLeads: "", design: "" };
export const introOf = (state: State, siteId: string | undefined): Intro => (siteId ? state.intros[siteId] : undefined) ?? emptyIntro;
export function saveIntro(siteId: string, intro: Intro) {
  const state = store.get();
  store.set({ ...state, intros: { ...state.intros, [siteId]: intro } });
}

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
  store.set({ ...state, diary: state.diary.some((d) => d.id === id) ? state.diary.map((d) => (d.id === id ? entry : d)) : [entry, ...state.diary] });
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
  if (delivery.paidOn || state.deliveries.find((d) => d.id === id)?.paidOn) publishPaid(delivery, delivery.paidOn);
  return id;
}

export function deleteDelivery(id: string) {
  const state = store.get();
  const gone = state.deliveries.find((d) => d.id === id);
  store.set({ ...state, deliveries: state.deliveries.filter((d) => d.id !== id) });
  if (gone) publishPaid(gone, null);
}

function publishPaid(d: Delivery, paidOn: string | null) {
  const site = siteById(store.get(), d.siteId);
  if (site) publish({ type: "delivery.paid", deliveryId: d.id, site: siteRefOf(site), supplier: d.supplier, number: d.number, net: d.amount, paidOn });
}

/** Paying a delivery note is an expense of its site (and of the firm); taking the payment back removes it. */
export function setDeliveryPaid(id: string, paid: boolean) {
  const state = store.get();
  const paidOn = paid ? today() : null;
  store.set({ ...state, deliveries: state.deliveries.map((d) => (d.id === id ? { ...d, paidOn } : d)) });
  const delivery = state.deliveries.find((d) => d.id === id);
  if (delivery) publishPaid(delivery, paidOn);
}

export const measuresOf = (state: State, siteId: string) => state.measures.filter((m) => m.siteId === siteId);
/** What is built and not invoiced yet, in money: the amount of the next interim invoice, without VAT. */
export const toInvoice = (lines: Measure[]) => Math.round(lines.reduce((s, m) => s + (m.measuredQty - m.invoicedQty) * m.unitPrice, 0) * 100) / 100;

export function saveMeasure(input: Omit<Measure, "id" | "invoicedQty" | "measuredQty"> & { id?: string; measuredQty?: number }) {
  const state = store.get();
  const previous = state.measures.find((m) => m.id === input.id);
  const line: Measure = { ...input, id: input.id ?? newId("ms"), measuredQty: input.measuredQty ?? previous?.measuredQty ?? 0, invoicedQty: previous?.invoicedQty ?? 0 };
  store.set({ ...state, measures: input.id ? state.measures.map((m) => (m.id === line.id ? line : m)) : [...state.measures, line] });
}

/** Writes the measured quantity of a line (never below what was already invoiced, so the book keeps its balance). */
export function setMeasured(id: string, measuredQty: number) {
  const state = store.get();
  store.set({ ...state, measures: state.measures.map((m) => (m.id === id ? { ...m, measuredQty: Math.max(m.invoicedQty, measuredQty) } : m)) });
}

export function deleteMeasure(id: string) {
  const state = store.get();
  store.set({ ...state, measures: state.measures.filter((m) => m.id !== id) });
}

/** Certifies what is built: every line is invoiced up to its measured quantity, and Finance is told the net amount. */
export function certifyMeasures(siteId: string): number {
  const state = store.get();
  const site = siteById(state, siteId);
  const net = toInvoice(measuresOf(state, siteId));
  if (!site || net <= 0) return 0;
  store.set({ ...state, measures: state.measures.map((m) => (m.siteId === siteId ? { ...m, invoicedQty: m.measuredQty } : m)) });
  publish({ type: "measurements.certified", projectId: site.projectId ?? site.id, net });
  return net;
}

/** The money in and out of one site: the paid invoices of its project, the paid delivery notes. Net, without VAT. */
export function siteBalance(state: State, site: Site) {
  const incomeRows = state.income.filter((i) => i.projectId === (site.projectId ?? site.id));
  const expenseRows = state.deliveries.filter((d) => d.siteId === site.id && d.paidOn);
  const incomeTotal = incomeRows.reduce((s, i) => s + i.net, 0);
  const expenseTotal = expenseRows.reduce((s, d) => s + d.amount, 0);
  return { income: incomeRows, expenses: expenseRows, incomeTotal, expenseTotal, result: incomeTotal - expenseTotal };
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

/** Money in for a project's site: kept as a row of the site's balance; a payment taken back removes it. */
on("invoice.paid", ({ invoiceId, projectId, number, net, paidOn }) => {
  const state = store.get();
  const rest = state.income.filter((i) => i.invoiceId !== invoiceId);
  store.set({ ...state, income: paidOn ? [{ invoiceId, projectId, number, net, paidOn }, ...rest] : rest });
});

/** The planner moved the site: its first and last day are the site's start and end. */
on("schedule.changed", ({ siteId, startOn, endOn }) => {
  const state = store.get();
  store.set({ ...state, sites: state.sites.map((s) => (s.id === siteId ? { ...s, startOn, endOn } : s)) });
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
