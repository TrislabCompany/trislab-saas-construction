// The story of the demo, told once. Every module builds its own example data from this file, so the same customer, site,
// person, quote and delivery note is the same everywhere: the quote that was accepted is the contract, the site, the
// book of measured quantities and the invoices; the diary of a day is the hours of those who were there; the planner's
// steps are the days of work of the crew. It is the cast of the prototype only: the real modules hold their own data and
// follow each other by events, so nothing but a seed reads this file.
//
// The firm is a small Slovenian builder with five employees, two subcontractors and two students. It has four sites that
// show every stage: one finished and paid (Horvat), one handed over with a few defects left (Novak), one under way
// (Mlinska) and one that starts soon (Krušnik); and three quotes still on the way (Zupan, Kovač, Dolina).
// All names, addresses and figures are invented. Dates are relative to today, so the story always reads as "now".
import type { AssetRef, CustomerRef, QuoteRef, SiteRef, WorkerKind, WorkerRef } from "@/mocks/contracts";
import { holidayOn } from "@/mocks/calendar";
import { addDays, today } from "@/mocks/util";

export const FIRM = { name: "Kranjc Gradnje d.o.o.", seat: "Vipava" };

// ── days ────────────────────────────────────────────────────────────────────────────────────────────────────────

const weekday = (date: string) => new Date(`${date}T12:00:00`).getDay();
/** A day the firm works: not a weekend, not a public holiday. */
export const isWorkday = (date: string) => weekday(date) !== 0 && weekday(date) !== 6 && !holidayOn(date);
export const prevWorkday = (date: string): string => (isWorkday(date) ? date : prevWorkday(addDays(date, -1)));
export const nextWorkday = (date: string): string => (isWorkday(date) ? date : nextWorkday(addDays(date, 1)));
/** The working day `n` working days before today (1 is the last one before today). */
export function workdaysAgo(n: number): string {
  let date = today();
  for (let left = n; left > 0; ) {
    date = addDays(date, -1);
    if (isWorkday(date)) left--;
  }
  return date;
}
export const countWorkdays = (from: string, to: string) => {
  let count = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) if (isWorkday(d)) count++;
  return count;
};
const mondayOnOrAfter = (date: string) => addDays(date, (8 - weekday(date)) % 7);
/** The last day of a run of `workdays` working days that starts on `from`. */
function endOfRun(from: string, workdays: number): string {
  let date = from;
  for (let left = workdays - 1; left > 0; ) {
    date = addDays(date, 1);
    if (isWorkday(date)) left--;
  }
  return date;
}
const year = () => today().slice(0, 4);

// ── people, sites, assets ───────────────────────────────────────────────────────────────────────────────────────

const worker = (id: string, name: string, kind: WorkerKind): WorkerRef => ({ id, name, kind });
export const WORKER = {
  luka: worker("w-luka", "Luka Kranjc", "employee"),
  maja: worker("w-maja", "Maja Rupnik", "employee"),
  dejan: worker("w-dejan", "Dejan Jovanović", "employee"),
  bojan: worker("w-bojan", "Bojan Hribar", "employee"),
  vidmar: worker("w-vidmar", "Elektro Vidmar d.o.o.", "subcontractor"),
  zorn: worker("w-zorn", "Krovstvo Zorn s.p.", "subcontractor"),
  nika: worker("w-nika", "Nika Šinkovec", "student"),
  tim: worker("w-tim", "Tim Ažman", "student"),
};
export type WorkerKey = keyof typeof WORKER;

const site = (id: string, name: string, address: string): SiteRef => ({ id, name, address });
export const SITE = {
  mlinska: site("mlinska-fasada", "Fasada, Mlinska 12", "Mlinska ulica 12, Vipava"),
  krusnik: site("krusnik-pekarna", "Preureditev peči, Pekarna Krušnik", "Industrijska cona 3, Šempeter"),
  novak: site("novak-dozidava", "Dozidava, hiša Novak", "Vrtna ulica 3, Renče"),
  horvat: site("horvat-podstresje", "Ureditev podstrešja", "Trg svobode 5, Idrija"),
};
export type SiteKey = keyof typeof SITE;

const asset = (id: string, name: string): AssetRef => ({ id, name });
export const ASSET = {
  van: asset("a-van", "Kombi, bel"),
  truck: asset("a-truck", "Tovornjak kiper"),
  mixer: asset("a-mixer", "Betonski mešalnik"),
  scaffold: asset("a-scaffold", "Fasadni oder, komplet"),
  drill: asset("a-drill", "Vrtalno kladivo"),
  laser: asset("a-laser", "Rotacijski laserski nivelir"),
  saw: asset("a-saw", "Rezalnik ploščic"),
  grinder: asset("a-grinder", "Kotni brusilnik"),
};
export type AssetKey = keyof typeof ASSET;

// ── customers ───────────────────────────────────────────────────────────────────────────────────────────────────

export type CustomerSeed = CustomerRef & { kind: "private" | "company" | "public"; phone: string; note: string };
export const CUSTOMER_SEED: Record<string, CustomerSeed> = {
  zupan: { id: "c-zupan", name: "Družina Zupan", kind: "private", email: "zupan@example.com", phone: "031 000 101", address: "Gregorčičeva ulica 14, Ajdovščina", note: "Streha je poškodovana po toči." },
  kovac: { id: "c-kovac", name: "Marko Kovač s.p.", kind: "company", email: "kovac@example.com", phone: "031 000 102", address: "Cesta 9. korpusa 31, Nova Gorica", note: "Plača v osmih dneh." },
  mlinska: { id: "c-mlinska", name: "Stanovanjska skupnost Mlinska 12", kind: "company", email: "mlinska12@example.com", phone: "031 000 103", address: "Mlinska ulica 12, Vipava", note: "Upravnica: gospa Rejec." },
  krusnik: { id: "c-krusnik", name: "Pekarna Krušnik d.o.o.", kind: "company", email: "krusnik@example.com", phone: "031 000 104", address: "Industrijska cona 3, Šempeter", note: "Kontakt: lastnik, ob delavnikih po 14. uri." },
  horvat: { id: "c-horvat", name: "Anja Horvat", kind: "private", email: "horvat@example.com", phone: "031 000 105", address: "Trg svobode 5, Idrija", note: "" },
  dolina: { id: "c-dolina", name: "Občina Dolina", kind: "public", email: "obcina.dolina@example.com", phone: "031 000 106", address: "Šolska ulica 2, Dolina", note: "Javno naročilo." },
  novak: { id: "c-novak", name: "Peter Novak", kind: "private", email: "novak@example.com", phone: "031 000 107", address: "Vrtna ulica 3, Renče", note: "Dozidava družinske hiše." },
};
export const customerRef = ({ id, name, email, address }: CustomerSeed): CustomerRef => ({ id, name, email, address });
export const CUSTOMER = Object.fromEntries(Object.entries(CUSTOMER_SEED).map(([key, c]) => [key, customerRef(c)])) as Record<keyof typeof CUSTOMER_SEED, CustomerRef>;

// ── the accepted quotes: contract, site, measured quantities and invoices all come from these ─────────────────────

export type SeedLine = readonly [description: string, unit: string, quantity: number, unitPrice: number];
export type SeedQuote = { version: number; marginPct: number; lines: SeedLine[] };
export type JobKey = "mlinska" | "krusnik" | "novak" | "horvat";

export const QUOTE: Record<JobKey, SeedQuote> = {
  mlinska: {
    version: 2,
    marginPct: 8,
    lines: [
      ["Fasadni sistem, 12 cm EPS, komplet", "m²", 640, 58],
      ["Oder, najem", "m²", 640, 6.5],
      ["Sanacija ometa", "m²", 120, 12.5],
      ["Barvanje fasade, dva premaza", "m²", 640, 5],
    ],
  },
  krusnik: {
    version: 1,
    marginPct: 10,
    lines: [
      ["Rušenje stare peči z odvozom", "pavšal", 1, 2800],
      ["Zidava nove peči, šamotna opeka", "m³", 6.5, 1250],
      ["Dimnik, nerjaveča pločevina", "m", 9, 210],
      ["Zagon in preizkus", "pavšal", 1, 650],
    ],
  },
  novak: {
    version: 1,
    marginPct: 0,
    lines: [
      ["Izkop in betonski temelji", "pavšal", 1, 4800],
      ["Zidava z opeko, 25 cm", "m²", 125, 46],
      ["Strešna konstrukcija in kritina", "m²", 70, 98],
      ["Okna in vrata, dobava in vgradnja", "kos", 6, 640],
      ["Notranji omet, strojni", "m²", 260, 11.4],
      ["Estrih, 6 cm", "m²", 70, 17.2],
      ["Električne in vodovodne inštalacije", "pavšal", 1, 4500],
      ["Odvoz odpadnega materiala", "pavšal", 1, 380],
    ],
  },
  horvat: {
    version: 1,
    marginPct: 0,
    lines: [
      ["Mavčnokartonska obloga, 2 sloja", "m²", 96, 31],
      ["Toplotna izolacija, 20 cm", "m²", 96, 24],
      ["Parna zapora", "m²", 96, 3.8],
      ["Slikopleskarska dela", "m²", 180, 6.4],
    ],
  },
};
const round2 = (n: number) => Math.round(n * 100) / 100;
/** The lines of a quote, before the firm's margin. */
export const netOf = (q: SeedQuote) => q.lines.reduce((sum, [, , quantity, price]) => sum + quantity * price, 0);
/** What the client pays without VAT: the lines and the margin. */
export const exclVatOf = (key: JobKey) => round2(netOf(QUOTE[key]) * (1 + QUOTE[key].marginPct / 100));
export const VAT = 0.22;
export function quoteRefOf(key: JobKey): QuoteRef {
  const net = exclVatOf(key);
  const vat = round2(net * VAT);
  return { projectId: SITE[key].id, projectName: SITE[key].name, version: QUOTE[key].version, net, vat, total: round2(net + vat) };
}
/** A line of the quote at the price the client pays: the margin is spread over the lines, so the book of measured
 * quantities adds up to the contract. */
export const clientPrice = (key: JobKey, price: number) => round2(price * (1 + QUOTE[key].marginPct / 100));

// ── invoices: Finance issues them, Construction is told of the paid ones ──────────────────────────────────────────

export type InvoiceSeed = { id: string; number: string; job: JobKey; percent: number; issuedAgo: number; paidAgo: number | null };
export const INVOICE_SEED: InvoiceSeed[] = [
  { id: "i5", number: "2026-0009", job: "novak", percent: 30, issuedAgo: 20, paidAgo: 8 },
  { id: "i2", number: "2026-0008", job: "mlinska", percent: 30, issuedAgo: 25, paidAgo: null },
  { id: "i1", number: "2026-0007", job: "horvat", percent: 100, issuedAgo: 80, paidAgo: 70 },
  { id: "i4", number: "2026-0006", job: "novak", percent: 30, issuedAgo: 130, paidAgo: 118 },
  { id: "i3", number: "2026-0005", job: "novak", percent: 40, issuedAgo: 200, paidAgo: 190 },
];
/** The invoice's net amount, as Finance counts it. */
export const invoiceNetOf = (job: JobKey, percent: number) => Math.round(quoteRefOf(job).net * percent) / 100;
/** The day an invoice was issued, due and paid: always a working day. */
export const invoiceIssuedOn = (i: InvoiceSeed) => prevWorkday(addDays(today(), -i.issuedAgo));
export const invoiceDueOn = (i: InvoiceSeed) => addDays(invoiceIssuedOn(i), 14);
export const invoicePaidOn = (i: InvoiceSeed) => (i.paidAgo === null ? null : prevWorkday(addDays(today(), -i.paidAgo)));
/** The first number a new invoice gets: the last of the seed plus one. */
export const NEXT_INVOICE_NUMBER = INVOICE_SEED.length + 5;

// ── delivery notes: Construction holds them, Finance holds the paid ones as expenses ────────────────────────────────

export type DeliverySeed = {
  id: string;
  site: SiteKey;
  number: string;
  supplier: string;
  /** Calendar days ago; `workdays` marks a day counted in working days (the site is active now). */
  ago: number;
  workdays?: boolean;
  amount: number;
  paidAgo: number | null;
  lines: [description: string, quantity: number, unit: string][];
  by: WorkerKey;
  note?: string;
};
export const GMV = "Gradbeni material Vipava";
export const DELIVERY_SEED: DeliverySeed[] = [
  { id: "dn1", site: "mlinska", number: "DN-2041", supplier: GMV, ago: 8, workdays: true, amount: 6120, paidAgo: 2, lines: [["Fasadna plošča EPS 12 cm", 320, "m²"], ["Lepilo za izolacijo, 25 kg", 40, "kos"]], by: "luka" },
  { id: "dn2", site: "mlinska", number: "DN-2077", supplier: GMV, ago: 2, workdays: true, amount: 940, paidAgo: null, lines: [["Robni profil, 12 cm", 90, "m"]], by: "maja", note: "Dve paleti manjkata." },
  { id: "dn3", site: "novak", number: "DN-1788", supplier: GMV, ago: 156, amount: 4350, paidAgo: 150, lines: [["Opeka, paleta", 12, "pal"]], by: "luka" },
  { id: "dn4", site: "novak", number: "SK-311", supplier: "Strešna kritina Idrija", ago: 108, amount: 3900, paidAgo: 102, lines: [["Strešna kritina", 70, "m²"]], by: "luka" },
  { id: "dn5", site: "novak", number: "DN-1902", supplier: GMV, ago: 60, amount: 2780, paidAgo: 55, lines: [["Omet in lepilo", 90, "kos"]], by: "maja" },
  { id: "dn6", site: "novak", number: "OV-077", supplier: "Okna in vrata Ajdovščina", ago: 88, amount: 5200, paidAgo: 80, lines: [["Okna 120×140", 6, "kos"]], by: "luka" },
  { id: "dn7", site: "horvat", number: "DN-1561", supplier: GMV, ago: 146, amount: 1210, paidAgo: 138, lines: [["Mavčnokartonske plošče, 12,5 mm", 110, "m²"]], by: "maja" },
  { id: "dn8", site: "horvat", number: "DN-1577", supplier: GMV, ago: 138, amount: 1440, paidAgo: 130, lines: [["Kamena volna, 20 cm", 96, "m²"]], by: "maja" },
];
/** The day of a delivery note: a working day, so a note is never dated on a Sunday. */
export const deliveryDate = (d: DeliverySeed) => (d.workdays ? workdaysAgo(d.ago) : prevWorkday(addDays(today(), -d.ago)));
export const paidDate = (d: DeliverySeed) => (d.paidAgo === null ? null : prevWorkday(addDays(today(), -d.paidAgo)));

// ── the planner: steps of work, and from them the span of each site and the hours of the crew ─────────────────────────

export type StepSeed = { id: string; title: string; site: SiteKey; wave: "prep" | "build" | "finish"; from: number; to: number; workers: WorkerKey[]; assets?: AssetKey[] };
export const STEP_SEED: StepSeed[] = [
  // Horvat: finished and paid.
  { id: "st-h1", title: "Toplotna izolacija in parna zapora", site: "horvat", wave: "prep", from: -150, to: -128, workers: ["maja", "bojan"] },
  { id: "st-h2", title: "Mavčnokartonska obloga", site: "horvat", wave: "build", from: -127, to: -105, workers: ["maja", "bojan"] },
  { id: "st-h3", title: "Slikopleskarska dela", site: "horvat", wave: "finish", from: -104, to: -90, workers: ["nika", "dejan"] },
  // Novak: handed over, a few defects left.
  { id: "st-n1", title: "Temelji in plošča", site: "novak", wave: "prep", from: -210, to: -181, workers: ["luka", "maja", "bojan"], assets: ["mixer"] },
  { id: "st-n2", title: "Zidovi", site: "novak", wave: "build", from: -180, to: -121, workers: ["maja", "bojan", "dejan"], assets: ["mixer"] },
  { id: "st-n3", title: "Strešna konstrukcija in kritina", site: "novak", wave: "build", from: -120, to: -76, workers: ["zorn", "bojan"] },
  { id: "st-n4", title: "Okna, vrata in inštalacije", site: "novak", wave: "build", from: -90, to: -60, workers: ["vidmar", "luka", "maja", "dejan"] },
  { id: "st-n5", title: "Notranji omet in estrih", site: "novak", wave: "finish", from: -59, to: -46, workers: ["luka", "maja", "dejan", "bojan", "nika"] },
  { id: "st-n6", title: "Notranja dela in barvanje", site: "novak", wave: "finish", from: -45, to: -31, workers: ["luka", "maja", "dejan", "bojan"] },
  { id: "st-n7", title: "Odprava napak in primopredaja", site: "novak", wave: "finish", from: -30, to: -5, workers: ["tim"] },
  // Mlinska: under way.
  { id: "st-m1", title: "Postavitev odra", site: "mlinska", wave: "prep", from: -30, to: -24, workers: ["luka", "dejan", "bojan"], assets: ["scaffold"] },
  { id: "st-m2", title: "Sanacija ometa", site: "mlinska", wave: "prep", from: -23, to: -15, workers: ["luka", "maja", "dejan", "bojan"] },
  { id: "st-m3", title: "Izolacija, južna in severna stran", site: "mlinska", wave: "build", from: -14, to: 14, workers: ["luka", "maja", "dejan", "bojan", "nika"], assets: ["scaffold"] },
  { id: "st-m4", title: "Fasadni omet in barvanje", site: "mlinska", wave: "finish", from: 15, to: 42, workers: ["maja", "dejan", "nika"], assets: ["scaffold"] },
  { id: "st-m5", title: "Demontaža odra", site: "mlinska", wave: "finish", from: 43, to: 47, workers: ["dejan"] },
  // Krušnik: starts soon.
  { id: "st-k1", title: "Rušenje stare peči", site: "krusnik", wave: "prep", from: 16, to: 20, workers: ["luka", "bojan"] },
  { id: "st-k2", title: "Zidava nove peči", site: "krusnik", wave: "build", from: 21, to: 35, workers: ["bojan", "luka"], assets: ["mixer"] },
  { id: "st-k3", title: "Dimnik in elektrika", site: "krusnik", wave: "build", from: 30, to: 38, workers: ["zorn", "vidmar"] },
  { id: "st-k4", title: "Zagon in preizkus", site: "krusnik", wave: "finish", from: 39, to: 42, workers: ["luka", "bojan"] },
];
/** The days of a step: it starts on a working day and ends on one, so no step begins or ends on a weekend or a holiday. */
export function stepDates(s: { from: number; to: number }): { startOn: string; endOn: string } {
  const startOn = nextWorkday(addDays(today(), s.from));
  const endOn = prevWorkday(addDays(today(), s.to));
  return { startOn, endOn: endOn < startOn ? startOn : endOn };
}
/** The first and the last day of a site's plan. */
export function spanOfSite(key: SiteKey): { startOn: string; endOn: string } {
  const dates = STEP_SEED.filter((s) => s.site === key).map(stepDates);
  return { startOn: dates.map((d) => d.startOn).sort()[0]!, endOn: dates.map((d) => d.endOn).sort().at(-1)! };
}

// ── the diary: what was done on site on a day, and by whom ─────────────────────────────────────────────────────────

export type DiarySeed = {
  id: string;
  site: SiteKey;
  /** Working days ago (1 is the last working day); `ago` is used for the older sites, in calendar days. */
  wd?: number;
  ago?: number;
  weather: "sunny" | "cloudy" | "rain" | "snow";
  temperature: number;
  crew: WorkerKey[];
  assets: AssetKey[];
  hoursEach: number;
  work: string;
  issues: string;
  photos: number;
};
const MLINSKA_CREW: WorkerKey[] = ["luka", "maja", "dejan", "bojan"];
export const DIARY_SEED: DiarySeed[] = [
  { id: "d1", site: "mlinska", wd: 1, weather: "cloudy", temperature: 6, crew: [...MLINSKA_CREW, "nika"], assets: ["scaffold", "van"], hoursEach: 8, work: "Južna stran, 2. nadstropje: lepljenje in sidranje izolacijskih plošč. Oder je postavljen do strehe.", issues: "Lepilo za jutrišnji dan je še pri dobavitelju, dobava zamuja en dan.", photos: 3 },
  { id: "d2", site: "mlinska", wd: 2, weather: "cloudy", temperature: 7, crew: [...MLINSKA_CREW, "nika"], assets: ["scaffold", "van"], hoursEach: 8, work: "Južna stran, 1. nadstropje: lepljenje plošč okoli oken. Prevzem robnih profilov.", issues: "Dobavnica DN-2077: dve paleti robnih profilov manjkata.", photos: 2 },
  { id: "d3", site: "mlinska", wd: 3, weather: "sunny", temperature: 8, crew: MLINSKA_CREW, assets: ["scaffold"], hoursEach: 8, work: "Severna stran, 2. nadstropje: luknjanje in sidranje plošč.", issues: "", photos: 2 },
  { id: "d4", site: "mlinska", wd: 4, weather: "sunny", temperature: 8, crew: ["maja", "dejan", "bojan", "nika", "zorn"], assets: ["scaffold", "van"], hoursEach: 8, work: "Severna stran, pritličje in 1. nadstropje: montaža izolacije. Sanacija ometa pri vhodu končana. Krovstvo Zorn je namestilo pločevinaste okenske police.", issues: "", photos: 4 },
  { id: "d5", site: "mlinska", wd: 5, weather: "rain", temperature: 4, crew: ["luka", "maja", "dejan", "bojan"], assets: ["scaffold"], hoursEach: 6, work: "Dež: delo samo pod nadstreškom, rezanje plošč in priprava robnih profilov.", issues: "", photos: 1 },
  { id: "d6", site: "mlinska", wd: 6, weather: "cloudy", temperature: 7, crew: [...MLINSKA_CREW, "nika"], assets: ["scaffold", "van"], hoursEach: 8, work: "Zahodna stran končana do 2. nadstropja, brušenje plošč in kontrola ravnosti.", issues: "", photos: 2 },
  { id: "d7", site: "mlinska", wd: 7, weather: "sunny", temperature: 9, crew: [...MLINSKA_CREW, "nika"], assets: ["scaffold"], hoursEach: 8, work: "Zahodna stran, 1. nadstropje: lepljenje plošč in sidranje prvih vrst.", issues: "", photos: 2 },
  { id: "d8", site: "mlinska", wd: 8, weather: "cloudy", temperature: 7, crew: MLINSKA_CREW, assets: ["scaffold", "van"], hoursEach: 8, work: "Zahodna stran, pritličje: lepljenje plošč. Postavljeni robni profili.", issues: "", photos: 2 },
  { id: "d9", site: "krusnik", wd: 4, weather: "cloudy", temperature: 5, crew: ["luka", "vidmar"], assets: [], hoursEach: 3, work: "Ogled stare peči, meritve in dogovor o rušenju z lastnikom.", issues: "Odpadni material je treba odpeljati pred začetkom rušenja.", photos: 2 },
  { id: "d10", site: "novak", ago: 40, weather: "sunny", temperature: 11, crew: ["luka", "maja", "dejan", "bojan"], assets: ["van"], hoursEach: 8, work: "Popravila ometa in barvanje po vgradnji oken. Čiščenje prostorov.", issues: "", photos: 2 },
  { id: "d11", site: "novak", ago: 35, weather: "cloudy", temperature: 10, crew: ["luka", "maja", "dejan"], assets: ["van"], hoursEach: 6, work: "Pregled hiše z investitorjem, seznam manjših pomanjkljivosti.", issues: "Okno v 1. nadstropju je treba nastaviti.", photos: 3 },
];
export const diaryDate = (d: DiarySeed) => (d.wd !== undefined ? workdaysAgo(d.wd) : prevWorkday(addDays(today(), -(d.ago ?? 0))));

// ── leave: HRM keeps the requests; the hours of a day off are not worked ───────────────────────────────────────────

export type LeaveSeed = { id: string; worker: WorkerKey; kind: "annual" | "sick" | "study" | "unpaid"; from: string; to: string; status: "pending" | "approved" | "rejected"; note: string; requestedAgo: number };
const summer = (month: string, day: string) => nextWorkday(mondayOnOrAfter(`${year()}-${month}-${day}`));
const weekOf = (offset: number) => nextWorkday(mondayOnOrAfter(addDays(today(), offset)));
export const LEAVE_SEED: LeaveSeed[] = [
  { id: "lv1", worker: "maja", kind: "annual", from: summer("07", "13"), to: endOfRun(summer("07", "13"), 10), status: "approved", note: "Poletni dopust", requestedAgo: 240 },
  { id: "lv2", worker: "dejan", kind: "annual", from: summer("08", "03"), to: endOfRun(summer("08", "03"), 5), status: "approved", note: "Obisk družine doma", requestedAgo: 200 },
  { id: "lv3", worker: "luka", kind: "annual", from: summer("08", "17"), to: endOfRun(summer("08", "17"), 5), status: "approved", note: "Družinski dopust", requestedAgo: 190 },
  { id: "lv4", worker: "nika", kind: "sick", from: weekOf(-26), to: endOfRun(weekOf(-26), 3), status: "approved", note: "", requestedAgo: 20 },
  { id: "lv5", worker: "maja", kind: "annual", from: weekOf(20), to: endOfRun(weekOf(20), 5), status: "approved", note: "Družinski izlet", requestedAgo: 7 },
  { id: "lv6", worker: "dejan", kind: "annual", from: weekOf(30), to: endOfRun(weekOf(30), 4), status: "pending", note: "Obisk družine doma", requestedAgo: 2 },
  { id: "lv7", worker: "nika", kind: "study", from: weekOf(14), to: endOfRun(weekOf(14), 2), status: "pending", note: "Izpiti", requestedAgo: 3 },
];
/** Is the person away on an approved leave that day. */
export const isAway = (worker: WorkerKey, date: string) => LEAVE_SEED.some((l) => l.worker === worker && l.status === "approved" && l.from <= date && date <= l.to);

// ── hours: the diary, the plan and what a person typed ─────────────────────────────────────────────────────────────

export type HourSeed = { id: string; worker: WorkerKey; site: SiteKey; date: string; hours: number; source: "diary" | "schedule" | "manual"; sourceId: string | null };
/** Hours of the last weeks: the diary says who was on site; where there is no diary, the plan says who was meant to be. */
export function hoursSeed(): HourSeed[] {
  const hours: HourSeed[] = [];
  const has = (worker: WorkerKey, date: string) => hours.some((h) => h.worker === worker && h.date === date);
  const diaryDays = new Set<string>();
  for (const d of DIARY_SEED) {
    const date = diaryDate(d);
    diaryDays.add(`${d.site}|${date}`);
    for (const w of d.crew) if (!isAway(w, date)) hours.push({ id: `h-${d.id}-${w}`, worker: w, site: d.site, date, hours: d.hoursEach, source: "diary", sourceId: d.id });
  }
  // The site lead was at the other site part of one day, and typed those hours himself.
  const split = workdaysAgo(4);
  hours.push({ id: "h-split", worker: "luka", site: "mlinska", date: split, hours: 5, source: "manual", sourceId: null });
  for (let back = 75; back >= 1; back--) {
    const date = addDays(today(), -back);
    if (!isWorkday(date)) continue;
    for (const step of STEP_SEED) {
      const { startOn, endOn } = stepDates(step);
      if (startOn > date || endOn < date) continue;
      if (diaryDays.has(`${step.site}|${date}`)) continue;
      for (const w of step.workers) {
        if (has(w, date) || isAway(w, date)) continue;
        hours.push({ id: `h-${step.id}-${w}-${date}`, worker: w, site: step.site, date, hours: 8, source: "schedule", sourceId: step.id });
      }
    }
  }
  return hours;
}
