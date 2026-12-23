// Module CRM: the people and companies the firm builds for. Example data (invented names). It owns the customer; every
// other module keeps only a `CustomerRef` of it and follows `customer.changed`.
import { publish } from "@/mocks/bus";
import type { CustomerRef } from "@/mocks/contracts";
import { CUSTOMER_SEED } from "@/mocks/scenario";
import { byCustomer, staffOnly } from "@/mocks/row-access";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type CustomerKind = "private" | "company" | "public";
export type Customer = CustomerRef & { kind: CustomerKind; phone: string; note: string };

const customers: Customer[] = Object.values(CUSTOMER_SEED);

/** An enquiry moves from new to won or lost; "won" is the point where Quotes starts a project of it. */
export type EnquiryStage = "new" | "contacted" | "visit" | "quoted" | "won" | "lost";
export const ENQUIRY_STAGES: EnquiryStage[] = ["new", "contacted", "visit", "quoted", "won", "lost"];
export type EnquirySource = "phone" | "email" | "web" | "referral";
export const ENQUIRY_SOURCES: EnquirySource[] = ["phone", "email", "web", "referral"];
export type Enquiry = {
  id: string;
  /** What the person wants done: it names the project when the enquiry is won. */
  title: string;
  /** Who asked, as they gave it; a customer is made of it when the job is won. */
  name: string;
  email: string;
  phone: string;
  address: string;
  source: EnquirySource;
  stage: EnquiryStage;
  receivedOn: string;
  note: string;
  /** The customer this became: set once, so the same person is not made twice. */
  customerId: string | null;
};

const ago = (days: number) => addDays(today(), -days);
// The enquiries that became a job are the customers of the sites and quotes; the others are still open or lost.
const of = (key: keyof typeof CUSTOMER_SEED) => {
  const { id, name, email, phone, address } = CUSTOMER_SEED[key]!;
  return { customerId: id, name, email, phone, address };
};
const enquiries: Enquiry[] = [
  { id: "e1", title: "Streha garaže", name: "Jure Oblak", email: "oblak@example.com", phone: "031 000 111", address: "Cesta v Log 8, Ajdovščina", source: "phone", stage: "new", receivedOn: ago(1), note: "Želi ogled še ta teden.", customerId: null },
  { id: "e2", title: "Izolacija družinske hiše", name: "Družina Kos", email: "kos@example.com", phone: "031 000 112", address: "Pot na grič 4, Vipava", source: "web", stage: "contacted", receivedOn: ago(4), note: "Poslali smo vprašalnik o hiši.", customerId: null },
  { id: "e3", title: "Nova terasa", name: "Marta Polak", email: "polak@example.com", phone: "031 000 113", address: "Ulica 5. maja 2, Nova Gorica", source: "referral", stage: "visit", receivedOn: ago(9), note: "Ogled je dogovorjen, stranka pokliče za uro.", customerId: null },
  { id: "e4", title: "Fasada trgovine", name: "Trgovina Zora d.o.o.", email: "zora@example.com", phone: "031 000 114", address: "Glavni trg 1, Idrija", source: "email", stage: "quoted", receivedOn: ago(16), note: "Ponudba je poslana, čakamo odgovor.", customerId: null },
  { id: "e5", title: "Ograja in vrata", name: "Boris Mlakar", email: "mlakar@example.com", phone: "031 000 115", address: "Gozdna 9, Šempeter", source: "phone", stage: "lost", receivedOn: ago(30), note: "Izbral je drugega izvajalca.", customerId: null },
  { id: "e6", title: "Prenova strehe, Zupanova hiša", ...of("zupan"), source: "phone", stage: "visit", receivedOn: ago(12), note: "Ogled je opravljen, popis del je prejet.", },
  { id: "e7", title: "Adaptacija kopalnice", ...of("kovac"), source: "referral", stage: "quoted", receivedOn: ago(20), note: "Ponudba je poslana, čakamo odgovor.", },
  { id: "e8", title: "Fasada, Mlinska 12", ...of("mlinska"), source: "email", stage: "won", receivedOn: ago(80), note: "Podpisana pogodba, delo poteka.", },
  { id: "e9", title: "Preureditev peči, Pekarna Krušnik", ...of("krusnik"), source: "web", stage: "won", receivedOn: ago(60), note: "Delo se začne čez dva tedna.", },
  { id: "e10", title: "Dozidava, hiša Novak", ...of("novak"), source: "referral", stage: "won", receivedOn: ago(260), note: "Hiša je predana.", },
  { id: "e11", title: "Ureditev podstrešja", ...of("horvat"), source: "phone", stage: "won", receivedOn: ago(190), note: "Zaključeno in plačano.", },
];

// An investor sees their own customer record; enquiries (people who are not customers yet) are the firm's own.
const store = createStore({ customers, enquiries }, (s) => ({ customers: byCustomer(s.customers, (c) => c.id), enquiries: staffOnly(s.enquiries) }));
export const useCrm = store.use;

/** The public query other modules and pickers use: a snapshot, not the record. */
export const listCustomerRefs = (): CustomerRef[] => store.get().customers.map(refOf);
export const customerById = (id: string | null | undefined) => store.get().customers.find((c) => c.id === id);
export const refOf = ({ id, name, email, address }: Customer): CustomerRef => ({ id, name, email, address });

export function saveCustomer(input: Omit<Customer, "id"> & { id?: string }): string {
  const id = input.id ?? newId("c-");
  const customer: Customer = { ...input, id };
  const state = store.get();
  store.set({ ...state, customers: input.id ? state.customers.map((c) => (c.id === id ? customer : c)) : [customer, ...state.customers] });
  publish({ type: "customer.changed", customer: refOf(customer) });
  return id;
}

export function deleteCustomer(id: string) {
  const state = store.get();
  store.set({ ...state, customers: state.customers.filter((c) => c.id !== id) });
}

export const enquiryById = (state: { enquiries: Enquiry[] }, id: string | undefined) => state.enquiries.find((e) => e.id === id);

export function saveEnquiry(input: Omit<Enquiry, "id" | "customerId" | "receivedOn"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("e");
  const previous = state.enquiries.find((e) => e.id === id);
  const enquiry: Enquiry = { ...input, id, customerId: previous?.customerId ?? null, receivedOn: previous?.receivedOn ?? today() };
  store.set({ ...state, enquiries: input.id ? state.enquiries.map((e) => (e.id === id ? enquiry : e)) : [enquiry, ...state.enquiries] });
  return id;
}

export function setEnquiryStage(id: string, stage: EnquiryStage) {
  const state = store.get();
  store.set({ ...state, enquiries: state.enquiries.map((e) => (e.id === id ? { ...e, stage } : e)) });
}

/** The job is won: the person becomes a customer (once) and Quotes is told to start a project for them. */
export function winEnquiry(id: string): CustomerRef | null {
  const state = store.get();
  const enquiry = state.enquiries.find((e) => e.id === id);
  if (!enquiry) return null;
  const existing = enquiry.customerId ? state.customers.find((c) => c.id === enquiry.customerId) : undefined;
  const customerId = existing?.id ?? saveCustomer({ name: enquiry.name, kind: "private", email: enquiry.email, phone: enquiry.phone, address: enquiry.address, note: enquiry.title });
  store.set({ ...store.get(), enquiries: store.get().enquiries.map((e) => (e.id === id ? { ...e, stage: "won", customerId } : e)) });
  const customer = customerById(customerId);
  if (!customer) return null;
  publish({ type: "enquiry.won", enquiryId: id, title: enquiry.title, customer: refOf(customer) });
  return refOf(customer);
}
