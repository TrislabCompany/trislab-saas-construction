// The register of authorised engineers (the Chamber of Engineers' public directory, izs.si/imenik/pooblasceni-inzenirji), as
// far as the site diary and the site need it: who is the designer, the person in charge of the works, the supervisor.
// The prototype searches a small invented list with the same columns as the directory (professional title, field, number,
// status); the product searches the chamber's directory itself. Nothing here is a real person.

export type EngineerTitle = "authorised" | "supervising" | "surveyor";
export type EngineerField = "A" | "G" | "S" | "E" | "T" | "PV" | "Geo" | "P";
export const ENGINEER_TITLES: EngineerTitle[] = ["authorised", "supervising", "surveyor"];
export const ENGINEER_FIELDS: EngineerField[] = ["A", "G", "S", "E", "T", "PV", "Geo", "P"];

export type Engineer = {
  id: string;
  name: string;
  /** The number in the chamber's register: the letter of the field and four digits. */
  number: string;
  title: EngineerTitle;
  field: EngineerField;
  /** What the engineer does within the field, when they agreed to publish it. */
  speciality: string;
  active: boolean;
  company: string;
  city: string;
};

const e = (n: number, name: string, number: string, title: EngineerTitle, field: EngineerField, speciality: string, company: string, city: string, active = true): Engineer => ({
  id: `eng-${n}`,
  name,
  number,
  title,
  field,
  speciality,
  active,
  company,
  city,
});

export const ENGINEERS: Engineer[] = [
  e(1, "Zala Kocjan", "A-0417", "authorised", "A", "stanovanjske stavbe, obnova fasad", "Arhitekturni biro Kocjan", "Vipava"),
  e(2, "Boštjan Brič", "G-2210", "authorised", "G", "konstrukcije, odri in začasni objekti", "Statika Brič d.o.o.", "Ajdovščina"),
  e(3, "Mojca Vidmar", "E-1186", "authorised", "E", "elektroinštalacije v stavbah", "Elektro Vidmar d.o.o.", "Nova Gorica"),
  e(4, "Anže Lenarčič", "S-0932", "authorised", "S", "ogrevanje, prezračevanje, hlajenje", "Termo projekt Lenarčič", "Šempeter"),
  e(5, "Katja Zorn", "G-2874", "supervising", "G", "nadzor gradbenih del", "Nadzor Zorn s.p.", "Idrija"),
  e(6, "Primož Rupnik", "G-1953", "supervising", "G", "nadzor, gradbena dela v stavbah", "Gradbeni nadzor Rupnik", "Postojna"),
  e(7, "Tadeja Hribar", "PV-0145", "authorised", "PV", "požarna varnost stavb", "Požarna varnost Hribar", "Ljubljana"),
  e(8, "Jure Šinkovec", "T-0668", "authorised", "T", "varnost in zdravje pri delu na gradbiščih", "Varno delo d.o.o.", "Nova Gorica"),
  e(9, "Maša Ažman", "Geo-0391", "surveyor", "Geo", "zakoličba, geodetski posnetek", "Geodetska pisarna Ažman", "Sežana"),
  e(10, "Gregor Horvat", "A-0522", "authorised", "A", "javne stavbe, adaptacije", "Horvat arhitekti", "Ljubljana"),
  e(11, "Neža Kovač", "G-3105", "authorised", "G", "ceste in komunalna oprema", "Kovač inženiring", "Koper"),
  e(12, "Rok Zupan", "P-0207", "authorised", "P", "prometna ureditev gradbišč", "Promet Zupan", "Maribor"),
  e(13, "Ivana Dolina", "E-1404", "supervising", "E", "nadzor električnih inštalacij", "Dolina nadzor", "Kranj"),
  e(14, "Matej Novak", "S-1017", "authorised", "S", "strojne inštalacije, plin", "Novak strojne inštalacije", "Celje", false),
  e(15, "Urška Kranjc", "A-0388", "authorised", "A", "energetsko sanirane stavbe", "Kranjc arhitektura", "Bled"),
  e(16, "Peter Jovanović", "G-2640", "authorised", "G", "temeljenje, zidane konstrukcije", "Jovanović projekt", "Tolmin"),
];

const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export type EngineerQuery = { text: string; title: EngineerTitle | "all"; field: EngineerField | "all"; activeOnly: boolean };
export const EMPTY_QUERY: EngineerQuery = { text: "", title: "all", field: "all", activeOnly: true };

/** The engineers that match: the text in the name, number, company, city or speciality (also without the diacritics), and the filters. */
export function searchEngineers(query: EngineerQuery): Engineer[] {
  const needle = fold(query.text.trim());
  return ENGINEERS.filter(
    (x) =>
      (!query.activeOnly || x.active) &&
      (query.title === "all" || x.title === query.title) &&
      (query.field === "all" || x.field === query.field) &&
      (needle === "" || fold(`${x.name} ${x.number} ${x.company} ${x.city} ${x.speciality}`).includes(needle)),
  ).sort((a, b) => a.name.localeCompare(b.name));
}

/** The line a person's entry reads as in a form field of the diary: "Zala Kocjan, A-0417, arhitekt, Arhitekturni biro Kocjan, Vipava". */
export function engineerLine(x: Engineer, title: string): string {
  return `${x.name}, ${x.number}, ${title}, ${x.company}, ${x.city}`;
}
