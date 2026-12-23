// Module CRM, contracts: the agreements the firm makes with a customer: for works, for a supply, for a subcontract, or a
// framework for a longer time. A contract keeps the customer as a snapshot (`CustomerRef`) and the project it is for by id and
// name. Its documents (the signed pdf, the annexes) are in the Files module, attached at the level "contract". Example data.
import { on } from "@/mocks/bus";
import type { CustomerRef } from "@/mocks/contracts";
import { CUSTOMER, SITE, exclVatOf } from "@/mocks/scenario";
import { byCustomer } from "@/mocks/row-access";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type ContractKind = "works" | "supply" | "subcontract" | "framework";
export const CONTRACT_KINDS: ContractKind[] = ["works", "supply", "subcontract", "framework"];
export type ContractStatus = "draft" | "sent" | "signed";

export type Contract = {
  id: string;
  title: string;
  kind: ContractKind;
  customer: CustomerRef;
  /** What it is for, as a name; empty when it is not for one project. */
  projectName: string;
  /** The agreed amount without VAT, or 0 when it is not fixed (a framework). */
  amount: number;
  status: ContractStatus;
  signedOn: string | null;
  /** The day it ends; reminders for the owner come from it. */
  validTo: string | null;
  note: string;
};

const day = today();
// A works contract is made when the quote is accepted: its amount is the quote's, without VAT. It runs to the end of the
// guarantee, which is two years after the site is handed over.
const contracts: Contract[] = [
  { id: "ct1", title: "Obnova fasade, Mlinska 12", kind: "works", customer: CUSTOMER.mlinska, projectName: SITE.mlinska.name, amount: exclVatOf("mlinska"), status: "signed", signedOn: addDays(day, -42), validTo: addDays(day, 47 + 730), note: "Predujem 30 %, nato obračun po izmerjenih količinah." },
  { id: "ct2", title: "Preureditev peči", kind: "works", customer: CUSTOMER.krusnik, projectName: SITE.krusnik.name, amount: exclVatOf("krusnik"), status: "signed", signedOn: addDays(day, -25), validTo: addDays(day, 42 + 730), note: "Začetek del čez dva tedna." },
  { id: "ct3", title: "Okvirni dogovor za popravila, tri leta", kind: "framework", customer: CUSTOMER.krusnik, projectName: "", amount: 0, status: "sent", signedOn: null, validTo: addDays(day, 365 * 3), note: "Urne postavke so v prilogi." },
  { id: "ct4", title: "Dozidava družinske hiše", kind: "works", customer: CUSTOMER.novak, projectName: SITE.novak.name, amount: exclVatOf("novak"), status: "signed", signedOn: addDays(day, -225), validTo: addDays(day, -5 + 730), note: "Plačilo v treh obrokih: 40 %, 30 % in 30 %." },
  { id: "ct5", title: "Ureditev podstrešja", kind: "works", customer: CUSTOMER.horvat, projectName: SITE.horvat.name, amount: exclVatOf("horvat"), status: "signed", signedOn: addDays(day, -165), validTo: addDays(day, -90 + 730), note: "" },
];

const store = createStore({ contracts }, (s) => ({ contracts: byCustomer(s.contracts, (c) => c.customer?.id) }));
export const useAgreements = store.use;
export const contractById = (state: { contracts: Contract[] }, id: string | undefined) => state.contracts.find((c) => c.id === id);

export function saveContract(input: Omit<Contract, "id" | "status" | "signedOn"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("ct");
  const previous = state.contracts.find((c) => c.id === id);
  const next: Contract = { ...input, id, status: previous?.status ?? "draft", signedOn: previous?.signedOn ?? null };
  store.set({ contracts: input.id ? state.contracts.map((c) => (c.id === id ? next : c)) : [next, ...state.contracts] });
  return id;
}

export function setContractStatus(id: string, status: ContractStatus) {
  store.set({ contracts: store.get().contracts.map((c) => (c.id === id ? { ...c, status, signedOn: status === "signed" ? today() : status === "draft" ? null : c.signedOn } : c)) });
}

export function deleteContract(id: string) {
  store.set({ contracts: store.get().contracts.filter((c) => c.id !== id) });
}

on("customer.changed", ({ customer }) => {
  store.set({ contracts: store.get().contracts.map((c) => (c.customer.id === customer.id ? { ...c, customer } : c)) });
});
