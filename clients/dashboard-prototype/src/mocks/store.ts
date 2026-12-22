// The data of the prototype and everything a button does to it, in memory. Names and amounts are made up. The shapes
// follow what the planned contracts will carry (steps 1.2.1 to 1.4.3), but nothing here is read from an API: when the
// real contracts exist, the pages read them instead and these actions become calls.
import { useSyncExternalStore } from "react";
import { REVIEW_LINES, VAT_RATE, type PriceMatch, type ReadLine } from "@/mocks/review";

export { VAT_RATE };

export type ProjectStatus = "quoting" | "sent" | "declined" | "accepted" | "building" | "invoiced";
// What the firm does next on a project. Each value is a key of the projects catalog (`next.*`).
export type NextStep = "files" | "review" | "send" | "waiting" | "revise" | "start" | "invoice" | "done";
export type FileKind = "bill" | "photo" | "drawing";
export type ProjectFile = { id: string; name: string; sizeKb: number; kind: FileKind; linesRead: number | null };
export type QuoteLine = { id: string; number: string; description: string; unit: string; quantity: number; unitPrice: number };
export type QuoteStatus = "draft" | "sent" | "accepted" | "declined";
export type Quote = {
  id: string;
  version: number;
  status: QuoteStatus;
  lines: QuoteLine[];
  /** The firm's margin on the lines, in percent. */
  marginPct: number;
  validDays: number;
  note: string;
  sentTo: string | null;
  sentOn: string | null;
};
export type Project = {
  id: string;
  name: string;
  client: string;
  clientEmail: string;
  address: string;
  status: ProjectStatus;
  files: ProjectFile[];
  /** The lines read from the bill of quantities, until the quote is made from them. */
  reviewLines: ReadLine[] | null;
  decisions: Record<string, PriceMatch>;
  quotes: Quote[];
  updated: string;
};
export type PriceItem = {
  id: string;
  name: string;
  unit: string;
  unitPrice: number;
  category: PriceCategory;
  /** The price before the last change, when it changed since last month. */
  previous: number | null;
};
export type PriceCategory = "roof" | "facade" | "masonry" | "tiling" | "general";
export const PRICE_CATEGORIES: PriceCategory[] = ["roof", "facade", "masonry", "tiling", "general"];
export type HourEntry = { id: string; projectId: string; date: string; hours: number };
export type Weather = "sunny" | "cloudy" | "rain" | "snow";
export type DiaryEntry = {
  id: string;
  projectId: string;
  date: string;
  weather: Weather;
  temperature: number;
  crew: number;
  work: string;
  issues: string;
  photos: number;
};

type Db = {
  projects: Project[];
  prices: PriceItem[];
  hours: HourEntry[];
  /** Weeks (the Monday's date) the person has handed in. */
  submittedWeeks: string[];
  /** The projects shown in the hours grid beyond the ones with hours in the week. */
  hoursProjects: string[];
  diary: DiaryEntry[];
};

// ── dates ───────────────────────────────────────────────────────────────────────────────────────────────────────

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

// ── seed ────────────────────────────────────────────────────────────────────────────────────────────────────────

let counter = 100;
export const newId = (prefix: string) => `${prefix}${++counter}`;

const quoteLines = (rows: [string, string, number, number][]): QuoteLine[] =>
  rows.map(([description, unit, quantity, unitPrice], index) => ({
    id: `ql${index + 1}`,
    number: `${Math.floor(index / 2) + 1}.${(index % 2) + 1}`,
    description,
    unit,
    quantity,
    unitPrice,
  }));

const quote = (version: number, status: QuoteStatus, lines: QuoteLine[], extra: Partial<Quote> = {}): Quote => ({
  id: `q${version}`,
  version,
  status,
  lines,
  marginPct: 0,
  validDays: 30,
  note: "",
  sentTo: null,
  sentOn: null,
  ...extra,
});

const bill = (id: string, name: string, sizeKb: number, linesRead: number): ProjectFile => ({ id, name, sizeKb, kind: "bill", linesRead });

function seed(): Db {
  const day = today();
  const monday = weekStart(day);
  const lastMonday = addDays(monday, -7);

  const projects: Project[] = [
    {
      id: "zupan-streha",
      name: "Prenova strehe, Zupanova hiša",
      client: "Družina Zupan",
      clientEmail: "zupan@example.com",
      address: "Mlinska cesta 14, Ajdovščina",
      status: "quoting",
      files: [bill("f1", "Popis del – streha.pdf", 842, 9), { id: "f2", name: "Fotografija strehe, jug.jpg", sizeKb: 3120, kind: "photo", linesRead: null }],
      reviewLines: REVIEW_LINES,
      decisions: {},
      quotes: [],
      updated: addDays(day, -1),
    },
    {
      id: "kovac-kopalnica",
      name: "Adaptacija kopalnice",
      client: "Marko Kovač s.p.",
      clientEmail: "kovac@example.com",
      address: "Cesta 9. korpusa 31, Nova Gorica",
      status: "sent",
      files: [bill("f1", "Popis del – kopalnica.xlsx", 96, 24)],
      reviewLines: null,
      decisions: {},
      quotes: [
        quote(
          1,
          "sent",
          quoteLines([
            ["Rušenje obstoječih ploščic in estriha", "m²", 14, 22.5],
            ["Hidroizolacija tal in sten", "m²", 22, 18.4],
            ["Polaganje keramičnih ploščic, stene", "m²", 28, 46],
            ["Polaganje keramičnih ploščic, tla", "m²", 7, 52],
            ["Montaža sanitarne opreme, komplet", "kos", 1, 1450],
            ["Odvoz odpadnega materiala", "pavšal", 1, 380],
          ]),
          { sentTo: "kovac@example.com", sentOn: addDays(day, -3), marginPct: 12 },
        ),
      ],
      updated: addDays(day, -3),
    },
    {
      id: "mlinska-fasada",
      name: "Fasada, Mlinska 12",
      client: "Stanovanjska skupnost Mlinska 12",
      clientEmail: "mlinska12@example.com",
      address: "Mlinska ulica 12, Vipava",
      status: "building",
      files: [bill("f1", "Popis del – fasada.pdf", 1210, 31), { id: "f2", name: "Načrt fasade.pdf", sizeKb: 5400, kind: "drawing", linesRead: null }],
      reviewLines: null,
      decisions: {},
      quotes: [
        quote(1, "declined", quoteLines([["Fasadni sistem, 12 cm EPS, komplet", "m²", 640, 62], ["Oder, najem", "m²", 640, 7.5], ["Sanacija ometa", "m²", 120, 14]]), { sentTo: "mlinska12@example.com", sentOn: addDays(day, -40) }),
        quote(2, "accepted", quoteLines([["Fasadni sistem, 12 cm EPS, komplet", "m²", 640, 58], ["Oder, najem", "m²", 640, 6.5], ["Sanacija ometa", "m²", 120, 12.5], ["Barvanje fasade, dva premaza", "m²", 640, 5.2]]), { sentTo: "mlinska12@example.com", sentOn: addDays(day, -30), marginPct: 8 }),
      ],
      updated: day,
    },
    {
      id: "krusnik-pekarna",
      name: "Preureditev peči, Pekarna Krušnik",
      client: "Pekarna Krušnik d.o.o.",
      clientEmail: "krusnik@example.com",
      address: "Industrijska cona 3, Šempeter",
      status: "accepted",
      files: [bill("f1", "Popis del – peč.pdf", 640, 18)],
      reviewLines: null,
      decisions: {},
      quotes: [
        quote(1, "accepted", quoteLines([["Rušenje stare peči z odvozom", "pavšal", 1, 2800], ["Zidava nove peči, šamotna opeka", "m³", 6.5, 1250], ["Dimnik, nerjaveča pločevina", "m", 9, 210], ["Zagon in preizkus", "pavšal", 1, 650]]), { sentTo: "krusnik@example.com", sentOn: addDays(day, -12), marginPct: 10 }),
      ],
      updated: addDays(day, -8),
    },
    {
      id: "horvat-podstresje",
      name: "Ureditev podstrešja",
      client: "Anja Horvat",
      clientEmail: "horvat@example.com",
      address: "Trg svobode 5, Idrija",
      status: "invoiced",
      files: [bill("f1", "Popis del – podstrešje.pdf", 520, 22)],
      reviewLines: null,
      decisions: {},
      quotes: [
        quote(1, "accepted", quoteLines([["Mavčnokartonska obloga, 2 sloja", "m²", 96, 31], ["Toplotna izolacija, 20 cm", "m²", 96, 24], ["Parna zapora", "m²", 96, 3.8], ["Slikopleskarska dela", "m²", 180, 6.4]]), { sentTo: "horvat@example.com", sentOn: addDays(day, -60) }),
      ],
      updated: addDays(day, -14),
    },
    {
      id: "dolina-igrisce",
      name: "Tlakovanje ob šoli",
      client: "Občina Dolina",
      clientEmail: "obcina.dolina@example.com",
      address: "Šolska ulica 2, Dolina",
      status: "quoting",
      files: [bill("f1", "Popis del – tlakovanje.pdf", 410, 12)],
      reviewLines: null,
      decisions: {},
      quotes: [
        quote(1, "draft", quoteLines([["Izkop in planiranje", "m²", 380, 4.4], ["Tamponski sloj, 20 cm", "m²", 380, 9.2], ["Betonski tlakovci, 8 cm", "m²", 380, 27.5], ["Robniki", "m", 124, 11.8]]), { marginPct: 6 }),
      ],
      updated: addDays(day, -2),
    },
  ];

  const price = (id: string, name: string, unit: string, unitPrice: number, category: PriceCategory, previous: number | null = null): PriceItem => ({ id, name, unit, unitPrice, category, previous });
  const prices: PriceItem[] = [
    price("p1", "Rušenje strešne kritine", "m²", 9.8, "roof"),
    price("p2", "Odstranitev letvanja", "m²", 3.2, "roof"),
    price("p3", "Paroprepustna folija", "m²", 4.1, "roof"),
    price("p4", "Kamena volna, 18 cm", "m²", 21.4, "roof", 19.9),
    price("p5", "Kamena volna, 22 cm", "m²", 25.8, "roof"),
    price("p6", "Letvanje strehe", "m", 2.9, "roof"),
    price("p7", "Betonski strešnik", "m²", 28.6, "roof"),
    price("p8", "Slemenjak, komplet", "m", 17.5, "roof"),
    price("p9", "Slemenska letev", "m", 6.2, "roof"),
    price("p10", "Žleb RŽ 125", "m", 14.9, "roof"),
    price("p11", "Fasadni sistem, 12 cm EPS", "m²", 58, "facade"),
    price("p12", "Oder, najem", "m²", 6.5, "facade"),
    price("p13", "Sanacija ometa", "m²", 12.5, "facade"),
    price("p14", "Barvanje fasade, dva premaza", "m²", 5.2, "facade"),
    price("p15", "Zidava s porobetonom, 20 cm", "m²", 38, "masonry"),
    price("p16", "Zidava z opeko, 25 cm", "m²", 46, "masonry"),
    price("p17", "Estrih, 6 cm", "m²", 17.2, "masonry", 15.8),
    price("p18", "Notranji omet, strojni", "m²", 11.4, "masonry"),
    price("p19", "Hidroizolacija tal in sten", "m²", 18.4, "tiling"),
    price("p20", "Lepilo za ploščice, material", "m²", 6.9, "tiling", 6.1),
    price("p21", "Polaganje keramičnih ploščic, stene", "m²", 46, "tiling"),
    price("p22", "Polaganje keramičnih ploščic, tla", "m²", 52, "tiling"),
    price("p23", "Odvoz odpadnega materiala", "pavšal", 380, "general"),
    price("p24", "Delovna ura, mojster", "h", 38, "general"),
    price("p25", "Delovna ura, pomočnik", "h", 26, "general"),
  ];

  const hours: HourEntry[] = [];
  const entry = (projectId: string, date: string, hoursWorked: number) => hours.push({ id: newId("h"), projectId, date, hours: hoursWorked });
  for (let i = 0; i < 5; i++) entry("mlinska-fasada", addDays(lastMonday, i), i === 4 ? 6 : 8);
  entry("krusnik-pekarna", addDays(lastMonday, 3), 2);
  entry("mlinska-fasada", monday, 8);
  if (day > monday) entry("mlinska-fasada", addDays(monday, 1), 7.5);
  if (day > monday) entry("krusnik-pekarna", addDays(monday, 1), 1);

  const diary: DiaryEntry[] = [
    { id: "d1", projectId: "mlinska-fasada", date: addDays(day, -1), weather: "cloudy", temperature: 6, crew: 5, work: "Lepljenje izolacije na južni strani, 2. nadstropje. Oder postavljen do strehe.", issues: "Dobava lepila zamuja en dan.", photos: 3 },
    { id: "d2", projectId: "mlinska-fasada", date: addDays(day, -3), weather: "rain", temperature: 4, crew: 3, work: "Dež: delo samo pod nadstreškom, rezanje plošč in priprava robnih profilov.", issues: "", photos: 1 },
    { id: "d3", projectId: "mlinska-fasada", date: addDays(day, -4), weather: "sunny", temperature: 8, crew: 5, work: "Montaža izolacije, severna stran, 1. nadstropje. Sanacija ometa pri vhodu končana.", issues: "", photos: 4 },
    { id: "d4", projectId: "krusnik-pekarna", date: addDays(day, -6), weather: "cloudy", temperature: 5, crew: 2, work: "Ogled stare peči, meritve in dogovor o rušenju z lastnikom.", issues: "Odpadni material je treba odpeljati pred začetkom.", photos: 2 },
  ];

  return { projects, prices, hours, submittedWeeks: [lastMonday], hoursProjects: [], diary };
}

// ── store ───────────────────────────────────────────────────────────────────────────────────────────────────────

let db: Db = seed();
const listeners = new Set<() => void>();
const commit = (next: Db) => {
  db = next;
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useDb = (): Db => useSyncExternalStore(subscribe, () => db);

export const projectOf = (state: Db, id: string | undefined) => state.projects.find((p) => p.id === id);

// ── derived ─────────────────────────────────────────────────────────────────────────────────────────────────────

export const linesToCheck = (project: Project) =>
  project.reviewLines?.filter((line) => line.status !== "matched" && !project.decisions[line.id]).length ?? 0;

export const lineUnitPrice = (project: Project, line: ReadLine): number | undefined =>
  project.decisions[line.id]?.unitPrice ?? (line.status === "matched" ? line.match?.unitPrice : undefined);

export const latestQuote = (project: Project): Quote | undefined => project.quotes.at(-1);

export function nextStepOf(project: Project): NextStep {
  const quote = latestQuote(project);
  if (project.reviewLines) return "review";
  if (project.status === "invoiced") return "done";
  if (project.status === "building") return "invoice";
  if (project.status === "accepted") return "start";
  if (project.status === "declined") return "revise";
  if (project.status === "sent") return "waiting";
  if (quote?.status === "draft") return "send";
  return project.files.some((file) => file.kind === "bill") ? "review" : "files";
}

export const quoteNet = (quote: Quote) => quote.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
export const quoteMargin = (quote: Quote) => (quoteNet(quote) * quote.marginPct) / 100;
export const quoteExclVat = (quote: Quote) => quoteNet(quote) + quoteMargin(quote);
export const quoteVat = (quote: Quote) => quoteExclVat(quote) * VAT_RATE;
export const quoteTotal = (quote: Quote) => quoteExclVat(quote) + quoteVat(quote);

export const hoursOfProject = (state: Db, projectId: string, from: string) =>
  state.hours.filter((h) => h.projectId === projectId && h.date >= from);

// ── actions: projects ───────────────────────────────────────────────────────────────────────────────────────────

const patchProject = (id: string, change: (project: Project) => Project) =>
  commit({ ...db, projects: db.projects.map((p) => (p.id === id ? { ...change(p), updated: today() } : p)) });

export function createProject(input: { name: string; client: string; clientEmail: string; address: string }): string {
  const id = `p-${input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "nov"}-${++counter}`;
  commit({
    ...db,
    projects: [
      { id, ...input, status: "quoting", files: [], reviewLines: null, decisions: {}, quotes: [], updated: today() },
      ...db.projects,
    ],
  });
  return id;
}

export function deleteProject(id: string) {
  commit({ ...db, projects: db.projects.filter((p) => p.id !== id) });
}

/** A file is added to a project. A bill of quantities is read at once: its lines wait to be checked. */
export function addFile(projectId: string, file: { name: string; sizeKb: number; kind: FileKind }) {
  patchProject(projectId, (project) => {
    const isBill = file.kind === "bill";
    const linesRead = isBill ? REVIEW_LINES.length : null;
    return {
      ...project,
      files: [...project.files, { id: newId("f"), ...file, linesRead }],
      reviewLines: isBill && project.quotes.length === 0 ? REVIEW_LINES : project.reviewLines,
      decisions: isBill && project.quotes.length === 0 ? {} : project.decisions,
    };
  });
}

export function removeFile(projectId: string, fileId: string) {
  patchProject(projectId, (project) => ({ ...project, files: project.files.filter((f) => f.id !== fileId) }));
}

export function decideLine(projectId: string, lineId: string, decision: PriceMatch) {
  patchProject(projectId, (project) => ({ ...project, decisions: { ...project.decisions, [lineId]: decision } }));
}

/** The quote is made from the checked lines: a draft, which the person completes and sends. */
export function createQuote(projectId: string): string | null {
  const project = projectOf(db, projectId);
  if (!project?.reviewLines || linesToCheck(project) > 0) return null;
  const lines: QuoteLine[] = project.reviewLines.flatMap((line) => {
    const unitPrice = lineUnitPrice(project, line);
    return unitPrice === undefined ? [] : [{ id: line.id, number: line.number, description: line.description, unit: line.unit, quantity: line.quantity, unitPrice }];
  });
  const version = project.quotes.length + 1;
  patchProject(projectId, (p) => ({
    ...p,
    status: "quoting",
    reviewLines: null,
    quotes: [...p.quotes, quote(version, "draft", lines, { marginPct: 10, sentTo: null })],
  }));
  return projectId;
}

export function updateQuote(projectId: string, quoteId: string, change: (quote: Quote) => Quote) {
  patchProject(projectId, (p) => ({ ...p, quotes: p.quotes.map((q) => (q.id === quoteId ? change(q) : q)) }));
}

export function sendQuote(projectId: string, quoteId: string, to: string) {
  updateQuote(projectId, quoteId, (q) => ({ ...q, status: "sent", sentTo: to, sentOn: today() }));
  patchProject(projectId, (p) => ({ ...p, status: "sent" }));
}

/** The client's answer, as the firm records it. */
export function answerQuote(projectId: string, quoteId: string, answer: "accepted" | "declined") {
  updateQuote(projectId, quoteId, (q) => ({ ...q, status: answer }));
  patchProject(projectId, (p) => ({ ...p, status: answer }));
}

/** A new version of the quote, as a draft, to change after the client asked for it. */
export function reviseQuote(projectId: string, quoteId: string) {
  patchProject(projectId, (p) => {
    const from = p.quotes.find((q) => q.id === quoteId) ?? p.quotes.at(-1);
    if (!from) return p;
    return { ...p, status: "quoting", quotes: [...p.quotes, { ...from, id: newId("q"), version: p.quotes.length + 1, status: "draft", sentTo: null, sentOn: null }] };
  });
}

export function startBuilding(projectId: string) {
  patchProject(projectId, (p) => ({ ...p, status: "building" }));
}

export function sendInvoice(projectId: string) {
  patchProject(projectId, (p) => ({ ...p, status: "invoiced" }));
}

// ── actions: price list ─────────────────────────────────────────────────────────────────────────────────────────

export function savePrice(item: Omit<PriceItem, "id" | "previous"> & { id?: string }) {
  if (item.id) {
    commit({
      ...db,
      prices: db.prices.map((p) =>
        p.id === item.id ? { ...p, ...item, id: p.id, previous: p.unitPrice !== item.unitPrice ? p.unitPrice : p.previous } : p,
      ),
    });
  } else {
    commit({ ...db, prices: [{ ...item, id: newId("p"), previous: null }, ...db.prices] });
  }
}

export function deletePrice(id: string) {
  commit({ ...db, prices: db.prices.filter((p) => p.id !== id) });
}

/** Items read from a price list file: here three example items, so the page shows what an import brings. */
export function importPrices(): number {
  const items: Omit<PriceItem, "id" | "previous">[] = [
    { name: "Fasadna izolacija, kamena volna, 14 cm", unit: "m²", unitPrice: 41.5, category: "facade" },
    { name: "Betonski tlakovci, 8 cm", unit: "m²", unitPrice: 27.5, category: "general" },
    { name: "Tamponski sloj, 20 cm", unit: "m²", unitPrice: 9.2, category: "general" },
  ];
  commit({ ...db, prices: [...items.map((item) => ({ ...item, id: newId("p"), previous: null })), ...db.prices] });
  return items.length;
}

/** The marks of "changed since last month" are read, so they stop asking for a look. */
export function acknowledgePriceChanges() {
  commit({ ...db, prices: db.prices.map((p) => ({ ...p, previous: null })) });
}

// ── actions: hours ──────────────────────────────────────────────────────────────────────────────────────────────

export function setHours(projectId: string, date: string, value: number) {
  const rest = db.hours.filter((h) => !(h.projectId === projectId && h.date === date));
  commit({ ...db, hours: value > 0 ? [...rest, { id: newId("h"), projectId, date, hours: value }] : rest });
}

export function addHoursProject(projectId: string) {
  if (!db.hoursProjects.includes(projectId)) commit({ ...db, hoursProjects: [...db.hoursProjects, projectId] });
}

export function copyWeek(from: string, to: string) {
  const copied = db.hours.filter((h) => h.date >= from && h.date < addDays(from, 7));
  const kept = db.hours.filter((h) => h.date < to || h.date >= addDays(to, 7));
  commit({
    ...db,
    hours: [...kept, ...copied.map((h) => ({ ...h, id: newId("h"), date: addDays(h.date, 7 * Math.round((Date.parse(to) - Date.parse(from)) / (7 * 86_400_000))) }))],
  });
}

export function submitWeek(week: string) {
  if (!db.submittedWeeks.includes(week)) commit({ ...db, submittedWeeks: [...db.submittedWeeks, week] });
}

export function reopenWeek(week: string) {
  commit({ ...db, submittedWeeks: db.submittedWeeks.filter((w) => w !== week) });
}

// ── actions: diary ──────────────────────────────────────────────────────────────────────────────────────────────

export function saveDiaryEntry(entry: Omit<DiaryEntry, "id"> & { id?: string }) {
  if (entry.id) {
    commit({ ...db, diary: db.diary.map((d) => (d.id === entry.id ? { ...entry, id: d.id } : d)) });
  } else {
    commit({ ...db, diary: [{ ...entry, id: newId("d") }, ...db.diary] });
  }
}

export function deleteDiaryEntry(id: string) {
  commit({ ...db, diary: db.diary.filter((d) => d.id !== id) });
}
