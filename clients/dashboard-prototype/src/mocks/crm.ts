// Module CRM: the people and companies the firm builds for. Example data (invented names). It owns the customer; every
// other module keeps only a `CustomerRef` of it and follows `customer.changed`.
import { publish } from "@/mocks/bus";
import type { CustomerRef } from "@/mocks/contracts";
import { createStore, newId } from "@/mocks/util";

export type CustomerKind = "private" | "company" | "public";
export type Customer = CustomerRef & { kind: CustomerKind; phone: string; note: string };

const customers: Customer[] = [
  { id: "c-zupan", name: "Družina Zupan", kind: "private", email: "zupan@example.com", phone: "031 000 101", address: "Mlinska cesta 14, Ajdovščina", note: "" },
  { id: "c-kovac", name: "Marko Kovač s.p.", kind: "company", email: "kovac@example.com", phone: "031 000 102", address: "Cesta 9. korpusa 31, Nova Gorica", note: "Plača v osmih dneh." },
  { id: "c-mlinska", name: "Stanovanjska skupnost Mlinska 12", kind: "company", email: "mlinska12@example.com", phone: "031 000 103", address: "Mlinska ulica 12, Vipava", note: "Upravnik: gospa Rejec." },
  { id: "c-krusnik", name: "Pekarna Krušnik d.o.o.", kind: "company", email: "krusnik@example.com", phone: "031 000 104", address: "Industrijska cona 3, Šempeter", note: "" },
  { id: "c-horvat", name: "Anja Horvat", kind: "private", email: "horvat@example.com", phone: "031 000 105", address: "Trg svobode 5, Idrija", note: "" },
  { id: "c-dolina", name: "Občina Dolina", kind: "public", email: "obcina.dolina@example.com", phone: "031 000 106", address: "Šolska ulica 2, Dolina", note: "Javno naročilo." },
  { id: "c-novak", name: "Peter Novak", kind: "private", email: "novak@example.com", phone: "031 000 107", address: "Vrtna ulica 3, Renče", note: "" },
];

const store = createStore({ customers });
export const useCrm = store.use;

/** The public query other modules and pickers use: a snapshot, not the record. */
export const listCustomerRefs = (): CustomerRef[] => store.get().customers.map(refOf);
export const customerById = (id: string | null | undefined) => store.get().customers.find((c) => c.id === id);
export const refOf = ({ id, name, email, address }: Customer): CustomerRef => ({ id, name, email, address });

export function saveCustomer(input: Omit<Customer, "id"> & { id?: string }): string {
  const id = input.id ?? newId("c-");
  const customer: Customer = { ...input, id };
  const state = store.get();
  store.set({ customers: input.id ? state.customers.map((c) => (c.id === id ? customer : c)) : [customer, ...state.customers] });
  publish({ type: "customer.changed", customer: refOf(customer) });
  return id;
}

export function deleteCustomer(id: string) {
  store.set({ customers: store.get().customers.filter((c) => c.id !== id) });
}
