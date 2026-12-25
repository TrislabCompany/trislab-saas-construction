// Module Quotes: the projects, their quotes and the price list. Names and amounts are made up. The shapes follow what
// the planned contracts will carry (steps 1.2.1 to 1.4.3), but nothing here is read from an API: when the real
// contracts exist, the pages read them instead and these actions become calls. The customer of a project is a snapshot
// (`client`, `clientEmail`, `address` and the CRM id `customerId`) that follows `customer.changed`; an accepted quote is
// published as `quote.accepted`, and the project follows the site (`site.started`) and the invoice (`invoice.created`).
import { useSyncExternalStore } from "react";
import { on, publish } from "@/mocks/bus";
import type { CustomerRef } from "@/mocks/contracts";
import { REVIEW_LINES, VAT_RATE, type PriceMatch, type ReadLine } from "@/mocks/review";
import { CUSTOMER, QUOTE, SITE } from "@/mocks/scenario";
import { settingNow } from "@/mocks/settings";
import { bySite, rowScope, scopeKey } from "@/mocks/row-access";
import { addDays, dataChanged, newId, today } from "@/mocks/util";

export { addDays, newId, today };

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
  /** The CRM customer, and the snapshot of it this project keeps: its name, e-mail and the site address. */
  customerId: string | null;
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

type Db = {
  projects: Project[];
  prices: PriceItem[];
};

// ── dates ───────────────────────────────────────────────────────────────────────────────────────────────────────


// ── seed ────────────────────────────────────────────────────────────────────────────────────────────────────────


const quoteLines = (rows: readonly (readonly [string, string, number, number])[]): QuoteLine[] =>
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

/** The customer of a project, as the project keeps it: the CRM id and a snapshot of the name, e-mail and address. */
const ownerOf = (key: keyof typeof CUSTOMER) => ({ customerId: CUSTOMER[key].id, client: CUSTOMER[key].name, clientEmail: CUSTOMER[key].email, address: CUSTOMER[key].address });

function seed(): Db {
  const day = today();

  const projects: Project[] = [
    {
      id: "zupan-streha",
      name: "Prenova strehe, Zupanova hiša",
      ...ownerOf("zupan"),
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
      ...ownerOf("kovac"),
      status: "sent",
      files: [bill("f1", "Popis del – kopalnica.xlsx", 96, 6)],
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
      id: SITE.mlinska.id,
      name: SITE.mlinska.name,
      ...ownerOf("mlinska"),
      status: "building",
      files: [bill("f1", "Popis del – fasada.pdf", 1210, QUOTE.mlinska.lines.length), { id: "f2", name: "Načrt fasade.pdf", sizeKb: 5400, kind: "drawing", linesRead: null }],
      reviewLines: null,
      decisions: {},
      quotes: [
        quote(1, "declined", quoteLines([["Fasadni sistem, 12 cm EPS, komplet", "m²", 640, 62], ["Oder, najem", "m²", 640, 7.5], ["Sanacija ometa", "m²", 120, 14]]), { sentTo: "mlinska12@example.com", sentOn: addDays(day, -68) }),
        quote(2, "accepted", quoteLines(QUOTE.mlinska.lines), { sentTo: "mlinska12@example.com", sentOn: addDays(day, -52), marginPct: QUOTE.mlinska.marginPct }),
      ],
      updated: day,
    },
    {
      id: SITE.krusnik.id,
      name: SITE.krusnik.name,
      ...ownerOf("krusnik"),
      status: "accepted",
      files: [bill("f1", "Popis del – peč.pdf", 640, QUOTE.krusnik.lines.length)],
      reviewLines: null,
      decisions: {},
      quotes: [
        quote(1, "accepted", quoteLines(QUOTE.krusnik.lines), { sentTo: "krusnik@example.com", sentOn: addDays(day, -40), marginPct: QUOTE.krusnik.marginPct }),
      ],
      updated: addDays(day, -8),
    },
    {
      id: SITE.horvat.id,
      name: SITE.horvat.name,
      ...ownerOf("horvat"),
      status: "invoiced",
      files: [bill("f1", "Popis del – podstrešje.pdf", 520, QUOTE.horvat.lines.length)],
      reviewLines: null,
      decisions: {},
      quotes: [
        quote(1, "accepted", quoteLines(QUOTE.horvat.lines), { sentTo: "horvat@example.com", sentOn: addDays(day, -175), marginPct: QUOTE.horvat.marginPct }),
      ],
      updated: addDays(day, -70),
    },
    {
      id: SITE.novak.id,
      name: SITE.novak.name,
      ...ownerOf("novak"),
      status: "invoiced",
      files: [bill("f1", "Popis del – dozidava.pdf", 1480, QUOTE.novak.lines.length), { id: "f2", name: "Načrt dozidave.pdf", sizeKb: 4200, kind: "drawing", linesRead: null }],
      reviewLines: null,
      decisions: {},
      quotes: [
        quote(1, "accepted", quoteLines(QUOTE.novak.lines), { sentTo: "novak@example.com", sentOn: addDays(day, -235), marginPct: QUOTE.novak.marginPct }),
      ],
      updated: addDays(day, -8),
    },
    {
      id: "dolina-igrisce",
      name: "Tlakovanje ob šoli",
      ...ownerOf("dolina"),
      status: "quoting",
      files: [bill("f1", "Popis del – tlakovanje.pdf", 410, 4)],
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
    price("p14", "Barvanje fasade, dva premaza", "m²", 5, "facade"),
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

  return { projects, prices };
}

// ── store ───────────────────────────────────────────────────────────────────────────────────────────────────────

let db: Db = seed();
const listeners = new Set<() => void>();
const commit = (next: Db) => {
  db = next;
  for (const listener of listeners) listener();
  dataChanged();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
// Row-level security, as in createStore: a person given sites sees the projects (and quotes) of those sites; the price list is not a row of a site.
let viewCache: { db: Db; key: string; view: Db } | null = null;
const visibleDb = (): Db => {
  const scope = rowScope();
  if (scope.unrestricted) return db;
  const key = scopeKey(scope);
  if (!viewCache || viewCache.db !== db || viewCache.key !== key) viewCache = { db, key, view: { ...db, projects: bySite(db.projects, (p) => p.id) } };
  return viewCache.view;
};
export const useDb = (): Db => useSyncExternalStore(subscribe, visibleDb);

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

// ── actions: projects ───────────────────────────────────────────────────────────────────────────────────────────

const patchProject = (id: string, change: (project: Project) => Project) =>
  commit({ ...db, projects: db.projects.map((p) => (p.id === id ? { ...change(p), updated: today() } : p)) });

/** A project of a customer: the customer's name and e-mail are kept as the project's own snapshot. */
export function createProject(input: { name: string; customer: CustomerRef; address: string }): string {
  const id = newId("p-");
  const { name, customer, address } = input;
  commit({
    ...db,
    projects: [
      { id, name, customerId: customer.id, client: customer.name, clientEmail: customer.email, address, status: "quoting", files: [], reviewLines: null, decisions: {}, quotes: [], updated: today() },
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
    quotes: [...p.quotes, quote(version, "draft", lines, { marginPct: 10, sentTo: null, validDays: Number(settingNow("quotes", "validDays")) })],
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
  const project = projectOf(db, projectId);
  const accepted = project?.quotes.find((q) => q.id === quoteId);
  if (answer === "accepted" && project && accepted) {
    // What the other modules need of an accepted quote: the project, the amounts and the customer. Not its lines.
    const net = Math.round(quoteExclVat(accepted) * 100) / 100;
    const vat = Math.round(quoteVat(accepted) * 100) / 100;
    publish({
      type: "quote.accepted",
      quote: { projectId, projectName: project.name, version: accepted.version, net, vat, total: Math.round((net + vat) * 100) / 100 },
      customer: project.customerId ? { id: project.customerId, name: project.client, email: project.clientEmail, address: project.address } : null,
    });
  }
}

/** A new version of the quote, as a draft, to change after the client asked for it. */
export function reviseQuote(projectId: string, quoteId: string) {
  patchProject(projectId, (p) => {
    const from = p.quotes.find((q) => q.id === quoteId) ?? p.quotes.at(-1);
    if (!from) return p;
    return { ...p, status: "quoting", quotes: [...p.quotes, { ...from, id: newId("q"), version: p.quotes.length + 1, status: "draft", sentTo: null, sentOn: null }] };
  });
}

// The work starting on site and the invoice are other modules' doings: the project follows their events.
/** An enquiry that became a job: a project of its customer, waiting for the plans and the bill of quantities. */
on("enquiry.won", ({ title, customer }) => {
  createProject({ name: title, customer, address: customer.address });
});

on("site.started", ({ projectId }) => {
  const project = projectOf(db, projectId);
  if (project?.status === "accepted") patchProject(projectId, (p) => ({ ...p, status: "building" }));
});

on("invoice.created", ({ projectId }) => {
  if (projectOf(db, projectId)) patchProject(projectId, (p) => ({ ...p, status: "invoiced" }));
});

on("customer.changed", ({ customer }) => {
  commit({
    ...db,
    projects: db.projects.map((p) => (p.customerId === customer.id ? { ...p, client: customer.name, clientEmail: customer.email } : p)),
  });
});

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


