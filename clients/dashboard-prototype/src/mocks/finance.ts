// Module Finance: the invoices the firm issues, and a light balance sheet (aktiva and pasiva). Example data. An invoice
// keeps a `CustomerRef` and a `QuoteRef` (the project and the amounts, not the quote's lines) and follows the customer's
// changes; an accepted quote reaches it as an event and waits here to be invoiced.
import { on, publish } from "@/mocks/bus";
import type { CustomerRef, QuoteRef } from "@/mocks/contracts";
import { addDays, createStore, newId, today } from "@/mocks/util";

export const VAT = 0.22;
export type InvoiceStatus = "draft" | "sent" | "paid";
export type Invoice = {
  id: string;
  number: string;
  customer: CustomerRef | null;
  quote: QuoteRef;
  /** The part of the quote this invoice asks for, in percent: an advance, an interim invoice, the rest. */
  percent: number;
  issuedOn: string;
  dueOn: string;
  status: InvoiceStatus;
};
/** An accepted quote that can be invoiced: what Finance was told of it. */
export type Billable = { quote: QuoteRef; customer: CustomerRef | null };

export type Side = "assets" | "liabilities";
export type BalanceGroup = "fixed" | "current" | "payables" | "loans";
export type BalanceLine = { id: string; side: Side; group: BalanceGroup; name: string; amount: number };

const day = today();
const quoteRef = (projectId: string, projectName: string, version: number, net: number): QuoteRef => {
  const vat = Math.round(net * VAT * 100) / 100;
  return { projectId, projectName, version, net, vat, total: Math.round((net + vat) * 100) / 100 };
};
const cust = (id: string, name: string, email: string, address: string): CustomerRef => ({ id, name, email, address });

const mlinska = { quote: quoteRef("mlinska-fasada", "Fasada, Mlinska 12", 2, 49796.64), customer: cust("c-mlinska", "Stanovanjska skupnost Mlinska 12", "mlinska12@example.com", "Mlinska ulica 12, Vipava") };
const krusnik = { quote: quoteRef("krusnik-pekarna", "Preureditev peči, Pekarna Krušnik", 1, 14811.5), customer: cust("c-krusnik", "Pekarna Krušnik d.o.o.", "krusnik@example.com", "Industrijska cona 3, Šempeter") };
const horvat = { quote: quoteRef("horvat-podstresje", "Ureditev podstrešja", 1, 6796.8), customer: cust("c-horvat", "Anja Horvat", "horvat@example.com", "Trg svobode 5, Idrija") };

const invoices: Invoice[] = [
  { id: "i1", number: "2026-0007", customer: horvat.customer, quote: horvat.quote, percent: 100, issuedOn: addDays(day, -80), dueOn: addDays(day, -66), status: "paid" },
  { id: "i2", number: "2026-0011", customer: mlinska.customer, quote: mlinska.quote, percent: 30, issuedOn: addDays(day, -25), dueOn: addDays(day, -11), status: "sent" },
];

const balance: BalanceLine[] = [
  { id: "b1", side: "assets", group: "current", name: "Bank account", amount: 18400 },
  { id: "b2", side: "assets", group: "current", name: "Materials in stock", amount: 3200 },
  { id: "b3", side: "assets", group: "fixed", name: "Vehicles and machines", amount: 41500 },
  { id: "b4", side: "assets", group: "fixed", name: "Tools", amount: 4800 },
  { id: "b5", side: "liabilities", group: "payables", name: "Suppliers", amount: 9600 },
  { id: "b6", side: "liabilities", group: "payables", name: "Taxes and contributions", amount: 4100 },
  { id: "b7", side: "liabilities", group: "loans", name: "Bank loan", amount: 22000 },
];

const store = createStore({ invoices, billable: [mlinska, krusnik] as Billable[], balance });
export const useFinance = store.use;
type State = ReturnType<typeof store.get>;

export const invoiceById = (state: State, id: string | undefined) => state.invoices.find((i) => i.id === id);
export const invoiceNet = (i: Invoice) => Math.round(i.quote.net * i.percent) / 100;
export const invoiceTotal = (i: Invoice) => Math.round(i.quote.total * i.percent) / 100;
/** The share of a quote already invoiced, in percent. */
export const invoicedPercent = (state: State, projectId: string) => state.invoices.filter((i) => i.quote.projectId === projectId).reduce((sum, i) => sum + i.percent, 0);
export const receivables = (state: State) => state.invoices.filter((i) => i.status === "sent").reduce((sum, i) => sum + invoiceTotal(i), 0);
export const isOverdue = (i: Invoice) => i.status === "sent" && i.dueOn < today();

/** The balance sheet: what the firm has (assets, with what customers owe), what it owes, and the equity that makes both sides equal. */
export function balanceSheet(state: State) {
  const lines = (side: Side) => state.balance.filter((l) => l.side === side);
  const owed = receivables(state);
  const assetsTotal = lines("assets").reduce((s, l) => s + l.amount, 0) + owed;
  const liabilitiesTotal = lines("liabilities").reduce((s, l) => s + l.amount, 0);
  return { owed, assets: lines("assets"), liabilities: lines("liabilities"), assetsTotal, liabilitiesTotal, equity: assetsTotal - liabilitiesTotal };
}

export function createInvoice(input: { projectId: string; percent: number; issuedOn: string; dueOn: string }): string | null {
  const state = store.get();
  const billable = state.billable.find((b) => b.quote.projectId === input.projectId);
  if (!billable) return null;
  const id = newId("i");
  const number = `2026-${String(12 + state.invoices.length).padStart(4, "0")}`;
  const invoice: Invoice = { id, number, customer: billable.customer, quote: billable.quote, percent: input.percent, issuedOn: input.issuedOn, dueOn: input.dueOn, status: "draft" };
  store.set({ ...state, invoices: [invoice, ...state.invoices] });
  publish({ type: "invoice.created", projectId: input.projectId, invoiceId: id });
  return id;
}

export function setInvoiceStatus(id: string, status: InvoiceStatus) {
  const state = store.get();
  store.set({ ...state, invoices: state.invoices.map((i) => (i.id === id ? { ...i, status } : i)) });
}

export function saveBalanceLine(input: Omit<BalanceLine, "id"> & { id?: string }) {
  const state = store.get();
  const line = { ...input, id: input.id ?? newId("b") };
  store.set({ ...state, balance: input.id ? state.balance.map((l) => (l.id === line.id ? line : l)) : [...state.balance, line] });
}

export function deleteBalanceLine(id: string) {
  const state = store.get();
  store.set({ ...state, balance: state.balance.filter((l) => l.id !== id) });
}

on("customer.changed", ({ customer }) => {
  const state = store.get();
  const swap = (c: CustomerRef | null) => (c?.id === customer.id ? customer : c);
  store.set({ ...state, invoices: state.invoices.map((i) => ({ ...i, customer: swap(i.customer) })), billable: state.billable.map((b) => ({ ...b, customer: swap(b.customer) })) });
});

on("quote.accepted", ({ quote, customer }) => {
  const state = store.get();
  const rest = state.billable.filter((b) => b.quote.projectId !== quote.projectId);
  store.set({ ...state, billable: [{ quote, customer }, ...rest] });
});
