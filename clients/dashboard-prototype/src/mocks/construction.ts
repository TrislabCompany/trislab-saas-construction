// Module Construction: the construction sites and everything that happens on one: the site diary, the delivery notes
// (dobavnice) and the defects. Example data. A site keeps a `CustomerRef`, a diary entry the `WorkerRef`s and `AssetRef`s
// of the day; it follows their changes by events, and it creates a site when a quote is accepted.
import { on, publish } from "@/mocks/bus";
import type { AssetRef, CustomerRef, SiteRef, WorkerRef } from "@/mocks/contracts";
import { ASSET, CUSTOMER, DELIVERY_SEED, DIARY_SEED, FIRM, INVOICE_SEED, QUOTE, SITE, WORKER, clientPrice, deliveryDate, diaryDate, invoiceNetOf, invoicePaidOn, paidDate, quoteRefOf, spanOfSite, type JobKey, type SiteKey } from "@/mocks/scenario";
import { bySite, canWriteSite, recordBySite } from "@/mocks/row-access";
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
export type Reporter = { id: string; name: string; kind: WorkerRef["kind"] | "investor" | "architect" | "supervisor" };
export type Defect = {
  id: string;
  siteId: string;
  title: string;
  description: string;
  severity: Severity;
  status: DefectStatus;
  photos: number;
  /** Who registered it: a person of the firm, or an outside party of the site (investor, architect, supervisor). */
  reportedBy: Reporter | null;
  assignee: WorkerRef | null;
  reportedOn: string;
  dueOn: string | null;
};

const day = today();
const { luka, maja, dejan } = WORKER;

const span = (key: SiteKey) => spanOfSite(key);
// A site's dates are those of its plan in the schedule; its customer is the one of its quote.
const siteOf = (key: JobKey, status: SiteStatus): Site => ({ ...SITE[key], customer: CUSTOMER[key], status, ...span(key), projectId: SITE[key].id });
const sites: Site[] = [siteOf("mlinska", "inProgress"), siteOf("krusnik", "todo"), siteOf("novak", "handover"), siteOf("horvat", "closed")];

const diary: DiaryEntry[] = DIARY_SEED.map((d) => ({
  id: d.id,
  siteId: SITE[d.site].id,
  date: diaryDate(d),
  weather: d.weather,
  temperature: d.temperature,
  workers: d.crew.map((key) => WORKER[key]),
  assets: d.assets.map((key) => ASSET[key]),
  hoursEach: d.hoursEach,
  work: d.work,
  issues: d.issues,
  photos: d.photos,
}));

// The paid ones match what Finance holds as expenses (the ids are the same).
const deliveries: Delivery[] = DELIVERY_SEED.map((d) => ({
  id: d.id,
  siteId: SITE[d.site].id,
  number: d.number,
  supplier: d.supplier,
  date: deliveryDate(d),
  lines: d.lines.map(([description, quantity, unit], index) => ({ id: `${d.id}-l${index + 1}`, description, quantity, unit })),
  receivedBy: WORKER[d.by],
  note: d.note ?? "",
  photos: d.id === "dn1" ? 1 : 0,
  amount: d.amount,
  paidOn: paidDate(d),
}));

// The paid invoices of the projects whose sites are here (the ids are Finance's invoices).
const income: Income[] = INVOICE_SEED.filter((i) => i.paidAgo !== null).map((i) => ({ invoiceId: i.id, projectId: SITE[i.job].id, number: i.number, net: invoiceNetOf(i.job, i.percent), paidOn: invoicePaidOn(i) ?? day }));

const defects: Defect[] = [
  { id: "df1", siteId: SITE.novak.id, title: "Razpoka v ometu ob vratih", description: "Lasna razpoka od vogala podboja, dolga 40 cm.", severity: "minor", status: "open", photos: 2, reportedBy: luka, assignee: maja, reportedOn: addDays(day, -4), dueOn: addDays(day, 6) },
  { id: "df2", siteId: SITE.novak.id, title: "Okno se ne zapira tesno", description: "Okno v prvem nadstropju ima na vrhu režo.", severity: "major", status: "fixing", photos: 1, reportedBy: luka, assignee: dejan, reportedOn: addDays(day, -6), dueOn: addDays(day, 2) },
  { id: "df3", siteId: SITE.mlinska.id, title: "Neenakomerno lepilo na severni steni", description: "", severity: "minor", status: "fixed", photos: 3, reportedBy: maja, assignee: dejan, reportedOn: addDays(day, -9), dueOn: null },
  { id: "df4", siteId: SITE.mlinska.id, title: "Na odru manjka ograja v 3. nadstropju", description: "Dva elementa zaščitne ograje sta bila odstranjena zaradi montaže in nista vrnjena. Do popravila se na tem delu ne dela.", severity: "critical", status: "open", photos: 1, reportedBy: maja, assignee: dejan, reportedOn: addDays(day, -1), dueOn: addDays(day, 1) },
  // Registered by the outside parties of a site (the investor, the architect, the supervisor): each sees and writes its own sites only.
  { id: "df5", siteId: SITE.mlinska.id, title: "Barva sokla se ne ujema z načrtom", description: "Sokel je v odtenku, ki ni v reviziji C načrta.", severity: "minor", status: "open", photos: 1, reportedBy: { id: "u-marija", name: "Marija Rejec", kind: "investor" }, assignee: maja, reportedOn: addDays(day, -2), dueOn: addDays(day, 6) },
  { id: "df6", siteId: SITE.horvat.id, title: "Višina strešnega okna ne ustreza", description: "Okno je 12 cm nižje, kot določa načrt podstrešja.", severity: "major", status: "fixing", photos: 2, reportedBy: { id: "u-zala", name: "Zala Kocjan", kind: "architect" }, assignee: luka, reportedOn: addDays(day, -9), dueOn: addDays(day, 3) },
  { id: "df7", siteId: SITE.krusnik.id, title: "Manjka potrdilo o ognjevarnosti izolacije", description: "Pred zaprtjem stene je treba priložiti potrdilo proizvajalca.", severity: "major", status: "open", photos: 0, reportedBy: { id: "u-katja", name: "Katja Zorn", kind: "supervisor" }, assignee: maja, reportedOn: addDays(day, -1), dueOn: addDays(day, 4) },
  { id: "df8", siteId: SITE.novak.id, title: "Neravna tla v novi dnevni sobi", description: "Odstopanje do 8 mm na dveh metrih, pred polaganjem parketa.", severity: "minor", status: "open", photos: 1, reportedBy: { id: "u-peter", name: "Peter Novak", kind: "investor" }, assignee: dejan, reportedOn: addDays(day, -3), dueOn: addDays(day, 5) },
];

// The book of measured quantities follows the accepted quote line by line, at the price the client pays. What is built
// so far and what was invoiced is the state of each site: Mlinska is a third done, Krušnik has not started, the others are done.
const measure = (siteId: string, description: string, unit: string, unitPrice: number, contractQty: number, measuredQty: number, invoicedQty: number): Measure => ({ id: newId("ms"), siteId, description, unit, unitPrice, contractQty, measuredQty, invoicedQty });
const measuresFromQuote = (job: JobKey, progress: ([measured: number, invoiced: number] | "all")[]): Measure[] =>
  QUOTE[job].lines.map(([description, unit, quantity, price], index) => {
    const step = progress[index] ?? "all";
    const [measured, invoiced] = step === "all" ? [quantity, quantity] : step;
    return measure(SITE[job].id, description, unit, clientPrice(job, price), quantity, measured, invoiced);
  });
const measures: Measure[] = [
  ...measuresFromQuote("mlinska", [[300, 140], [640, 640], [120, 120], [0, 0]]),
  ...measuresFromQuote("krusnik", [[0, 0], [0, 0], [0, 0], [0, 0]]),
  ...measuresFromQuote("novak", []),
  ...measuresFromQuote("horvat", []),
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
  /** The building permit the building is built by: number, date and the authority that gave it. */
  permitNumber: string;
  permitDate: string;
  permitAuthority: string;
  /** The contract of the works (number and date), when the works are not for the contractor's own use. */
  contractRef: string;
  /** The supervisor (nadzornik), the coordinator for safety and health on the site and the number of the safety plan. */
  supervisor: string;
  safetyCoordinator: string;
  safetyPlanNo: string;
  /** Who writes and keeps the diary and the book of measures. */
  diaryKeeper: string;
  /** 4. The design for the building permit: the designer, the number, the place and date, the lead designer. */
  design: string;
};
const intros: Record<string, Intro> = {
  [SITE.mlinska.id]: {
    purpose: "Stanovanjska stavba z 12 stanovanji",
    place: SITE.mlinska.address,
    buildKind: "Obnova fasade, toplotna izolacija",
    contractor: `${FIRM.name}, ${FIRM.seat}`,
    workLead: `${luka.name}, gradbeni tehnik`,
    siteManager: luka.name,
    partLeads: `Fasaderska dela: ${dejan.name}\nOder: ${dejan.name}`,
    permitNumber: "351-112/2026-8",
    permitDate: "2026-03-12",
    permitAuthority: "Upravna enota Ajdovščina",
    contractRef: "Pogodba o izvedbi fasade, 2026-04-02",
    supervisor: "Katja Zorn, G-2874, nadzorni inženir, Nadzor Zorn s.p., Idrija",
    safetyCoordinator: "Jure Šinkovec, T-0668, Varno delo d.o.o., Nova Gorica",
    safetyPlanNo: "VZD-2026-031",
    diaryKeeper: luka.name,
    design: "Zala Kocjan, univ. dipl. inž. arh., projekt 24-117, Vipava, 2026, vodja projekta Zala Kocjan",
  },
};

/** The price each job was accepted at (without VAT), by project: the income the firm expects from its site. */
const contracts: Record<string, number> = Object.fromEntries((["mlinska", "krusnik", "novak", "horvat"] as const).map((key) => [SITE[key].id, quoteRefOf(key).net]));

// Row-level security: a person given sites (an investor, an architect, a supervisor) reads only the rows of those sites.
const store = createStore({ sites, diary, deliveries, defects, income, measures, intros, contracts }, (s) => ({
  contracts: recordBySite(s.contracts),
  sites: bySite(s.sites, (x) => x.id),
  diary: bySite(s.diary, (x) => x.siteId),
  deliveries: bySite(s.deliveries, (x) => x.siteId),
  defects: bySite(s.defects, (x) => x.siteId),
  income: bySite(s.income, (x) => x.projectId),
  measures: bySite(s.measures, (x) => x.siteId),
  intros: recordBySite(s.intros),
}));
export const useConstruction = store.use;
type State = ReturnType<typeof store.get>;

export const emptyIntro: Intro = { purpose: "", place: "", buildKind: "", contractor: "", workLead: "", siteManager: "", partLeads: "", permitNumber: "", permitDate: "", permitAuthority: "", contractRef: "", supervisor: "", safetyCoordinator: "", safetyPlanNo: "", diaryKeeper: "", design: "" };
export const introOf = (state: State, siteId: string | undefined): Intro => (siteId ? state.intros[siteId] : undefined) ?? emptyIntro;
export function saveIntro(siteId: string, intro: Intro) {
  const state = store.get();
  store.set({ ...state, intros: { ...state.intros, [siteId]: intro } });
}

export const siteById = (state: State, id: string | null | undefined) => state.sites.find((s) => s.id === id);
export const siteRefOf = ({ id, name, address }: Site): SiteRef => ({ id, name, address });
/** The public query of the module: the sites a person can still work on, as snapshots. */
export const listSiteRefs = (): SiteRef[] => store.visible().sites.filter((s) => s.status !== "closed").map(siteRefOf);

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
  if (!canWriteSite(input.siteId)) return "";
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
  // Row-level security on a write: a row of a site the person was not given is refused, whatever the page did.
  const state = store.get();
  const id = input.id ?? newId("df");
  const previous = state.defects.find((d) => d.id === id);
  if (!canWriteSite(input.siteId) || (previous && !canWriteSite(previous.siteId))) return "";
  const defect: Defect = { ...input, id };
  store.set({ ...state, defects: input.id ? state.defects.map((d) => (d.id === id ? defect : d)) : [defect, ...state.defects] });
  return id;
}

export function setDefectStatus(id: string, status: DefectStatus) {
  const state = store.get();
  store.set({ ...state, defects: state.defects.map((d) => (d.id === id && canWriteSite(d.siteId) ? { ...d, status } : d)) });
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
    defects: state.defects.map((d) => ({ ...d, reportedBy: swap(d.reportedBy as WorkerRef | null), assignee: swap(d.assignee) })),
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

/** An approved extra work moves the end of the work by the days it needs. */
on("extra.approved", ({ siteId, extraDays }) => {
  const state = store.get();
  store.set({ ...state, sites: state.sites.map((s) => (s.id === siteId ? { ...s, endOn: addDays(s.endOn, extraDays) } : s)) });
});

on("asset.changed", ({ asset }) => {
  const state = store.get();
  store.set({ ...state, diary: state.diary.map((d) => ({ ...d, assets: d.assets.map((a) => (a.id === asset.id ? asset : a)) })) });
});

/** An accepted quote becomes a site that waits to start: the customer, the address and the name come with it. */
on("quote.accepted", ({ quote, customer: from }) => {
  store.set({ ...store.get(), contracts: { ...store.get().contracts, [quote.projectId]: quote.net } });
  const state = store.get();
  if (state.sites.some((s) => s.projectId === quote.projectId)) return;
  const site: Site = { id: quote.projectId, name: quote.projectName, address: from?.address ?? "", customer: from, status: "todo", startOn: addDays(today(), 14), endOn: addDays(today(), 44), projectId: quote.projectId };
  store.set({ ...state, sites: [site, ...state.sites] });
  publish({ type: "site.changed", site: siteRefOf(site), customerId: from?.id ?? null });
});
