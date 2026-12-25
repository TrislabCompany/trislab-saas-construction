// Module Files: the documents and photos of the firm, kept at the level they belong to. In the product this is the
// framework's Files module; here it is a small in-memory copy. A file is attached to a level: a person (certificates,
// proofs, a visa), a project (drawings of the customer), a site (the plans of the architect, the electrical and mechanical
// engineers, the landscape architect), a day of the diary (what was done, photographed by whoever did it), or the firm.
// A file holds the id and the label of what it is attached to, nothing else of that module's data.
import { ASSET, SITE, WORKER } from "@/mocks/scenario";
import { bySite } from "@/mocks/row-access";
import { createStore, newId, today, addDays } from "@/mocks/util";

export type FileLevel = "person" | "project" | "site" | "diary" | "company" | "asset" | "contract" | "order" | "merchant";
/** The kind of a file; a plan also says whose discipline it is. A policy is an insurance policy; an inspection is a
 * mechanic's or a technical inspection's report. */
export type FileKind = "plan" | "photo" | "certificate" | "proof" | "contract" | "policy" | "inspection" | "deliveryNote" | "other";
export type Discipline = "architect" | "electrical" | "mechanical" | "landscape" | "structural";
export const DISCIPLINES: Discipline[] = ["architect", "structural", "electrical", "mechanical", "landscape"];

export type Attachment = {
  id: string;
  level: FileLevel;
  /** The id of the person, project, site or diary entry this is attached to ("" for the firm). */
  ref: string;
  /** Its name for a person to read: "Luka Kranjc", "Fasada, Mlinska 12". */
  refLabel: string;
  name: string;
  kind: FileKind;
  discipline: Discipline | null;
  sizeKb: number;
  addedBy: string;
  addedOn: string;
};

const day = today();
const seed = (level: FileLevel, ref: string, refLabel: string, name: string, kind: FileKind, sizeKb: number, ago: number, addedBy: string, discipline: Discipline | null = null): Attachment => ({
  id: newId("f"),
  level,
  ref,
  refLabel,
  name,
  kind,
  discipline,
  sizeKb,
  addedBy,
  addedOn: addDays(day, -ago),
});

// The documents belong to the story of scenario.ts: the plans are those of the architect and the engineers of the two sites,
// the diary photos are those of the last day, the contract papers are those of the signed contract.
const files: Attachment[] = [
  seed("person", WORKER.luka.id, WORKER.luka.name, "Potrdilo o usposabljanju, delo na višini.pdf", "certificate", 410, 200, WORKER.luka.name),
  seed("person", WORKER.luka.id, WORKER.luka.name, "Vozniško dovoljenje, kopija.jpg", "proof", 220, 140, WORKER.luka.name),
  seed("person", WORKER.dejan.id, WORKER.dejan.name, "Dovoljenje za delo.pdf", "proof", 180, 60, "Pisarna"),
  seed("site", SITE.mlinska.id, SITE.mlinska.name, "Naročilo upravnika stavbe.pdf", "contract", 95, 80, "Pisarna"),
  seed("order", "or-mlinska-lepilo", "N-2026-012", "Dobavnica 4471.pdf", "deliveryNote", 210, 6, WORKER.maja.name),
  seed("order", "or-mlinska-lepilo", "N-2026-012", "Lepilo, paleta ob prevzemu.jpg", "photo", 1800, 6, WORKER.maja.name),
  seed("merchant", "mc-gc-vipava", "Gradbeni center Vipava d.o.o.", "Okvirna pogodba OP-2025-031.pdf", "contract", 480, 300, "Pisarna"),
  seed("merchant", "mc-gc-vipava", "Gradbeni center Vipava d.o.o.", "Cenik cement in malte.pdf", "other", 260, 40, "Pisarna"),
  seed("site", SITE.mlinska.id, SITE.mlinska.name, "Načrt fasade, sever in jug.pdf", "plan", 2400, 55, "Zala Kocjan, arhitektka", "architect"),
  seed("site", SITE.mlinska.id, SITE.mlinska.name, "Statika odra.pdf", "plan", 880, 50, "Boštjan Brič, statik", "structural"),
  seed("site", SITE.krusnik.id, SITE.krusnik.name, "Elektroinštalacije peči.pdf", "plan", 640, 20, "Elektro Vidmar d.o.o.", "electrical"),
  seed("site", SITE.krusnik.id, SITE.krusnik.name, "Dimnik in prezračevanje.pdf", "plan", 720, 18, "Boštjan Brič, statik", "mechanical"),
  seed("diary", "d1", "Mlinska 12", "Južna stran, 2. nadstropje.jpg", "photo", 1900, 1, WORKER.maja.name),
  seed("diary", "d1", "Mlinska 12", "Dobava lepila.jpg", "photo", 1500, 1, WORKER.luka.name),
  seed("asset", ASSET.van.id, ASSET.van.name, "Zavarovalna polica.pdf", "policy", 320, 150, "Pisarna"),
  seed("asset", ASSET.van.id, ASSET.van.name, "Poročilo tehničnega pregleda.pdf", "inspection", 210, 100, "Avtomehanik Lenarčič"),
  seed("asset", ASSET.van.id, ASSET.van.name, "Potrdilo mehanika, servis.pdf", "certificate", 180, 60, "Avtomehanik Lenarčič"),
  seed("asset", ASSET.scaffold.id, ASSET.scaffold.name, "Pregled odra.pdf", "inspection", 260, 40, "Boštjan Brič, statik"),
  seed("contract", "ct1", "Fasada, Mlinska 12", "Podpisana pogodba.pdf", "contract", 540, 42, "Pisarna"),
  seed("contract", "ct1", "Fasada, Mlinska 12", "Aneks 1, plačilo po fazah.pdf", "contract", 120, 40, "Pisarna"),
  seed("company", "", "", "Hišni red in varnostna navodila.pdf", "other", 310, 300, WORKER.luka.name),
];

// A file hangs on a level; only the project's and the site's files belong to a site (the rest is the firm's own).
const store = createStore({ files }, (s) => ({ files: bySite(s.files, (f) => (f.level === "site" || f.level === "project" ? f.ref : null)) }));
export const useFiles = store.use;

export const filesAt = (state: { files: Attachment[] }, level: FileLevel, ref: string) => state.files.filter((f) => f.level === level && f.ref === ref);

export function addFile(input: Omit<Attachment, "id" | "addedOn">): string {
  const id = newId("f");
  store.set({ files: [{ ...input, id, addedOn: today() }, ...store.get().files] });
  return id;
}

export function removeFile(id: string) {
  store.set({ files: store.get().files.filter((f) => f.id !== id) });
}
