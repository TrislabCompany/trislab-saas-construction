// Example data for the prototype. Names are made up. Shaped like what the planned contracts will carry
// (customers, investors and projects: step 1.2.1); nothing here is read from an API.

export type ProjectStatus = "quoting" | "sent" | "accepted" | "building" | "invoiced";

// What the firm does next on a project. Each value is a key of the projects catalog (`next.*`).
export type NextStep = "review" | "send" | "waiting" | "start" | "invoice" | "done";

export type Project = {
  id: string;
  name: string;
  client: string;
  address: string;
  status: ProjectStatus;
  /** The quote's total without VAT, in euro; null while there is no quote. */
  quoteTotal: number | null;
  next: NextStep;
  /** Lines still to check, for next === "review". */
  linesToCheck: number;
  updated: string;
  files: { id: string; name: string; sizeKb: number; linesRead: number | null }[];
  quotes: { id: string; version: number; draft: boolean; totalWithVat: number }[];
  hoursThisMonth: { hours: number; people: number };
  lastDiaryEntry: string | null;
};

export const PROJECTS: Project[] = [
  {
    id: "zupan-streha",
    name: "Prenova strehe, Zupanova hiša",
    client: "Družina Zupan",
    address: "Mlinska cesta 14, Ajdovščina",
    status: "quoting",
    quoteTotal: null,
    next: "review",
    linesToCheck: 3,
    updated: "2026-12-21",
    files: [
      { id: "f1", name: "Popis del – streha.pdf", sizeKb: 842, linesRead: 9 },
      { id: "f2", name: "Fotografija strehe, jug.jpg", sizeKb: 3120, linesRead: null },
    ],
    quotes: [],
    hoursThisMonth: { hours: 0, people: 0 },
    lastDiaryEntry: null,
  },
  {
    id: "kovac-kopalnica",
    name: "Adaptacija kopalnice",
    client: "Marko Kovač s.p.",
    address: "Cesta 9. korpusa 31, Nova Gorica",
    status: "sent",
    quoteTotal: 11840.5,
    next: "waiting",
    linesToCheck: 0,
    updated: "2026-12-19",
    files: [{ id: "f1", name: "Popis del – kopalnica.xlsx", sizeKb: 96, linesRead: 24 }],
    quotes: [{ id: "q1", version: 1, draft: false, totalWithVat: 14445.41 }],
    hoursThisMonth: { hours: 0, people: 0 },
    lastDiaryEntry: null,
  },
  {
    id: "mlinska-fasada",
    name: "Fasada, Mlinska 12",
    client: "Stanovanjska skupnost Mlinska 12",
    address: "Mlinska ulica 12, Vipava",
    status: "building",
    quoteTotal: 48200,
    next: "start",
    linesToCheck: 0,
    updated: "2026-12-22",
    files: [
      { id: "f1", name: "Popis del – fasada.pdf", sizeKb: 1210, linesRead: 31 },
      { id: "f2", name: "Načrt fasade.pdf", sizeKb: 5400, linesRead: null },
    ],
    quotes: [
      { id: "q1", version: 1, draft: false, totalWithVat: 55000 },
      { id: "q2", version: 2, draft: false, totalWithVat: 58804 },
    ],
    hoursThisMonth: { hours: 312.5, people: 5 },
    lastDiaryEntry: "2026-12-22",
  },
  {
    id: "krusnik-pekarna",
    name: "Preureditev peči, Pekarna Krušnik",
    client: "Pekarna Krušnik d.o.o.",
    address: "Industrijska cona 3, Šempeter",
    status: "accepted",
    quoteTotal: 27650,
    next: "start",
    linesToCheck: 0,
    updated: "2026-12-18",
    files: [{ id: "f1", name: "Popis del – peč.pdf", sizeKb: 640, linesRead: 18 }],
    quotes: [{ id: "q1", version: 1, draft: false, totalWithVat: 33733 }],
    hoursThisMonth: { hours: 0, people: 0 },
    lastDiaryEntry: null,
  },
  {
    id: "horvat-podstresje",
    name: "Ureditev podstrešja",
    client: "Anja Horvat",
    address: "Gregorčičeva 7, Nova Gorica",
    status: "invoiced",
    quoteTotal: 18900,
    next: "invoice",
    linesToCheck: 0,
    updated: "2026-12-10",
    files: [{ id: "f1", name: "Popis del – podstrešje.pdf", sizeKb: 520, linesRead: 22 }],
    quotes: [{ id: "q1", version: 1, draft: false, totalWithVat: 23058 }],
    hoursThisMonth: { hours: 96, people: 2 },
    lastDiaryEntry: "2026-12-09",
  },
  {
    id: "dolina-igrisce",
    name: "Tlakovanje ob šoli",
    client: "Občina Dolina",
    address: "Šolska pot 2, Dolina",
    status: "quoting",
    quoteTotal: 9320,
    next: "send",
    linesToCheck: 0,
    updated: "2026-12-20",
    files: [{ id: "f1", name: "Popis del – tlakovanje.pdf", sizeKb: 410, linesRead: 12 }],
    quotes: [{ id: "q1", version: 1, draft: true, totalWithVat: 11370.4 }],
    hoursThisMonth: { hours: 0, people: 0 },
    lastDiaryEntry: null,
  },
];

export function projectById(id: string | undefined): Project | undefined {
  return PROJECTS.find((project) => project.id === id);
}
