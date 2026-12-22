// Module CRM, contracts: the agreements the firm makes with a customer: for works, for a supply, for a subcontract, or a
// framework for a longer time. A contract keeps the customer as a snapshot (`CustomerRef`) and the project it is for by id and
// name. Its documents (the signed pdf, the annexes) are in the Files module, attached at the level "contract". Example data.
import { on } from "@/mocks/bus";
import type { CustomerRef } from "@/mocks/contracts";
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
const zupan: CustomerRef = { id: "c-zupan", name: "Družina Zupan", email: "zupan@example.com", address: "Mlinska cesta 14, Ajdovščina" };
const krusnik: CustomerRef = { id: "c-krusnik", name: "Pekarna Krušnik d.o.o.", email: "krusnik@example.com", address: "Industrijska cona 3, Šempeter" };
const mlinska: CustomerRef = { id: "c-mlinska", name: "Stanovanjska skupnost Mlinska 12", email: "mlinska12@example.com", address: "Mlinska ulica 12, Vipava" };

const contracts: Contract[] = [
  { id: "ct1", title: "Facade renovation, Mlinska 12", kind: "works", customer: mlinska, projectName: "Fasada, Mlinska 12", amount: 48000, status: "signed", signedOn: addDays(day, -70), validTo: addDays(day, 60), note: "Payment by phase." },
  { id: "ct2", title: "Oven rebuild", kind: "works", customer: krusnik, projectName: "Preureditev peči, Pekarna Krušnik", amount: 31500, status: "signed", signedOn: addDays(day, -25), validTo: addDays(day, 90), note: "" },
  { id: "ct3", title: "Framework for repairs, three years", kind: "framework", customer: krusnik, projectName: "", amount: 0, status: "sent", signedOn: null, validTo: addDays(day, 365 * 3), note: "Hourly rates in the annex." },
  { id: "ct4", title: "Terrace for the Zupan family", kind: "works", customer: zupan, projectName: "", amount: 9800, status: "draft", signedOn: null, validTo: null, note: "" },
];

const store = createStore({ contracts });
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
