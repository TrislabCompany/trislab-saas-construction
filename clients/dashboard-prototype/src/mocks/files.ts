// Module Files: the documents and photos of the firm, kept at the level they belong to. In the product this is the
// framework's Files module; here it is a small in-memory copy. A file is attached to a level: a person (certificates,
// proofs, a visa), a project (drawings of the customer), a site (the plans of the architect, the electrical and mechanical
// engineers, the landscape architect), a day of the diary (what was done, photographed by whoever did it), or the firm.
// A file holds the id and the label of what it is attached to, nothing else of that module's data.
import { createStore, newId, today, addDays } from "@/mocks/util";

export type FileLevel = "person" | "project" | "site" | "diary" | "company" | "asset" | "contract";
/** The kind of a file; a plan also says whose discipline it is. A policy is an insurance policy; an inspection is a
 * mechanic's or a technical inspection's report. */
export type FileKind = "plan" | "photo" | "certificate" | "proof" | "contract" | "policy" | "inspection" | "other";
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

const files: Attachment[] = [
  seed("person", "w-luka", "Luka Kranjc", "Certificate, work at height.pdf", "certificate", 410, 200, "Luka Kranjc"),
  seed("person", "w-luka", "Luka Kranjc", "Driving licence, copy.jpg", "proof", 220, 140, "Luka Kranjc"),
  seed("person", "w-dejan", "Dejan Blatnik", "Work visa.pdf", "proof", 180, 60, "Office"),
  seed("project", "mlinska-fasada", "Fasada, Mlinska 12", "Request of the building owner.pdf", "contract", 95, 70, "Office"),
  seed("site", "mlinska-fasada", "Fasada, Mlinska 12", "Facade plan, north and south.pdf", "plan", 2400, 55, "Architect Zala", "architect"),
  seed("site", "mlinska-fasada", "Fasada, Mlinska 12", "Scaffolding statics.pdf", "plan", 880, 50, "Engineer Bric", "structural"),
  seed("site", "krusnik-pekarna", "Preureditev peči, Pekarna Krušnik", "Oven electrics.pdf", "plan", 640, 20, "Electro Vidmar", "electrical"),
  seed("site", "krusnik-pekarna", "Preureditev peči, Pekarna Krušnik", "Chimney and ventilation.pdf", "plan", 720, 18, "Engineer Bric", "mechanical"),
  seed("diary", "d1", "Mlinska 12", "South wall, second floor.jpg", "photo", 1900, 1, "Maja Rupnik"),
  seed("diary", "d1", "Mlinska 12", "Adhesive delivery.jpg", "photo", 1500, 1, "Luka Kranjc"),
  seed("asset", "a-van", "Van, white", "Insurance policy.pdf", "policy", 320, 150, "Office"),
  seed("asset", "a-van", "Van, white", "Technical inspection report.pdf", "inspection", 210, 100, "Mechanic Lenarčič"),
  seed("asset", "a-van", "Van, white", "Mechanic's certificate, service.pdf", "certificate", 180, 60, "Mechanic Lenarčič"),
  seed("asset", "a-scaffold", "Facade scaffolding set", "Inspection of the scaffolding.pdf", "inspection", 260, 40, "Engineer Bric"),
  seed("contract", "ct1", "Facade renovation, Mlinska 12", "Signed contract.pdf", "contract", 540, 70, "Office"),
  seed("contract", "ct1", "Facade renovation, Mlinska 12", "Annex 1, payment by phase.pdf", "contract", 120, 68, "Office"),
  seed("company", "", "", "House rules and safety instructions.pdf", "other", 310, 300, "Director"),
];

const store = createStore({ files });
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
