// Module Finance: the invoices the firm issues, and a light balance sheet (aktiva and pasiva). Example data. An invoice
// keeps a `CustomerRef` and a `QuoteRef` (the project and the amounts, not the quote's lines) and follows the customer's
// changes; an accepted quote reaches it as an event and waits here to be invoiced.
import { on, publish } from "@/mocks/bus";
import type { CustomerRef, QuoteRef, SiteRef } from "@/mocks/contracts";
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
  /** The day the money arrived: the income of that day. */
  paidOn: string | null;
};
/** A paid delivery note, as Finance was told of it: the expense of the day it was paid. Not the delivery's lines. */
export type Expense = { id: string; site: SiteRef; supplier: string; number: string; net: number; paidOn: string };
/** An accepted quote that can be invoiced: what Finance was told of it. */
export type Billable = { quote: QuoteRef; customer: CustomerRef | null };

export type Side = "assets" | "liabilities";
export type BalanceGroup = "fixed" | "current" | "payables" | "loans";
/** `key` names a line the product knows (its name is translated); a line a person adds has only a `name`. */
export type BalanceKey = "bank" | "stock" | "fleet" | "tools" | "suppliers" | "taxes" | "loan";
export type BalanceLine = { id: string; side: Side; group: BalanceGroup; name: string; amount: number; key?: BalanceKey };

const day = today();
const quoteRef = (projectId: string, projectName: string, version: number, net: number): QuoteRef => {
  const vat = Math.round(net * VAT * 100) / 100;
  return { projectId, projectName, version, net, vat, total: Math.round((net + vat) * 100) / 100 };
};
const cust = (id: string, name: string, email: string, address: string): CustomerRef => ({ id, name, email, address });

const mlinska = { quote: quoteRef("mlinska-fasada", "Fasada, Mlinska 12", 2, 49796.64), customer: cust("c-mlinska", "Stanovanjska skupnost Mlinska 12", "mlinska12@example.com", "Mlinska ulica 12, Vipava") };
const krusnik = { quote: quoteRef("krusnik-pekarna", "Preureditev peči, Pekarna Krušnik", 1, 14811.5), customer: cust("c-krusnik", "Pekarna Krušnik d.o.o.", "krusnik@example.com", "Industrijska cona 3, Šempeter") };
const horvat = { quote: quoteRef("horvat-podstresje", "Ureditev podstrešja", 1, 6796.8), customer: cust("c-horvat", "Anja Horvat", "horvat@example.com", "Trg svobode 5, Idrija") };

const novak = { quote: quoteRef("novak-dozidava", "Dozidava, hiša Novak", 1, 31200), customer: cust("c-novak", "Peter Novak", "novak@example.com", "Vrtna ulica 3, Renče") };

const pay = (issuedOn: number, paidOn: number) => ({ issuedOn: addDays(day, issuedOn), dueOn: addDays(day, issuedOn + 14), paidOn: addDays(day, paidOn) });
const invoices: Invoice[] = [
  { id: "i2", number: "2026-0011", customer: mlinska.customer, quote: mlinska.quote, percent: 30, issuedOn: addDays(day, -25), dueOn: addDays(day, -11), status: "sent", paidOn: null },
  { id: "i1", number: "2026-0007", customer: horvat.customer, quote: horvat.quote, percent: 100, ...pay(-80, -70), status: "paid" },
  { id: "i3", number: "2026-0005", customer: novak.customer, quote: novak.quote, percent: 40, ...pay(-200, -190), status: "paid" },
  { id: "i4", number: "2026-0006", customer: novak.customer, quote: novak.quote, percent: 30, ...pay(-130, -118), status: "paid" },
  { id: "i5", number: "2026-0009", customer: novak.customer, quote: novak.quote, percent: 30, ...pay(-45, -33), status: "paid" },
];

// Seed lines are named by a key, so the sheet reads in the person's language; a line they add keeps the name they typed.
const balance: BalanceLine[] = [
  { id: "b1", side: "assets", group: "current", key: "bank", name: "Bank account", amount: 18400 },
  { id: "b2", side: "assets", group: "current", key: "stock", name: "Materials in stock", amount: 3200 },
  { id: "b3", side: "assets", group: "fixed", key: "fleet", name: "Vehicles and machines", amount: 41500 },
  { id: "b4", side: "assets", group: "fixed", key: "tools", name: "Tools", amount: 4800 },
  { id: "b5", side: "liabilities", group: "payables", key: "suppliers", name: "Suppliers", amount: 9600 },
  { id: "b6", side: "liabilities", group: "payables", key: "taxes", name: "Taxes and contributions", amount: 4100 },
  { id: "b7", side: "liabilities", group: "loans", key: "loan", name: "Bank loan", amount: 22000 },
];

const NOVAK: SiteRef = { id: "novak-dozidava", name: "Dozidava, hiša Novak", address: "Vrtna ulica 3, Renče" };
const MLINSKA: SiteRef = { id: "mlinska-fasada", name: "Fasada, Mlinska 12", address: "Mlinska ulica 12, Vipava" };
const GMV = "Gradbeni material Vipava";
// What Construction published when these delivery notes were paid (the ids are its delivery notes).
const expenses: Expense[] = [
  { id: "dn1", site: MLINSKA, supplier: GMV, number: "DN-2041", net: 6120, paidOn: addDays(day, -2) },
  { id: "dn3", site: NOVAK, supplier: GMV, number: "DN-1788", net: 4350, paidOn: addDays(day, -150) },
  { id: "dn4", site: NOVAK, supplier: "Strešna kritina Idrija", number: "SK-311", net: 3900, paidOn: addDays(day, -102) },
  { id: "dn5", site: NOVAK, supplier: GMV, number: "DN-1902", net: 2780, paidOn: addDays(day, -61) },
  { id: "dn6", site: NOVAK, supplier: "Okna in vrata Ajdovščina", number: "OV-077", net: 5200, paidOn: addDays(day, -27) },
];

const store = createStore({ invoices, billable: [mlinska, krusnik] as Billable[], balance, expenses });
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
  const invoice: Invoice = { id, number, customer: billable.customer, quote: billable.quote, percent: input.percent, issuedOn: input.issuedOn, dueOn: input.dueOn, status: "draft", paidOn: null };
  store.set({ ...state, invoices: [invoice, ...state.invoices] });
  publish({ type: "invoice.created", projectId: input.projectId, invoiceId: id });
  return id;
}

/** An invoice goes draft → sent → paid. Paying it is income of that day: the site of its project is told. */
export function setInvoiceStatus(id: string, status: InvoiceStatus) {
  const state = store.get();
  const paidOn = status === "paid" ? today() : null;
  store.set({ ...state, invoices: state.invoices.map((i) => (i.id === id ? { ...i, status, paidOn } : i)) });
  const invoice = state.invoices.find((i) => i.id === id);
  if (invoice && (status === "paid" || invoice.status === "paid")) {
    publish({ type: "invoice.paid", invoiceId: id, projectId: invoice.quote.projectId, number: invoice.number, net: invoiceNet(invoice), paidOn });
  }
}

/** One line of the income and expense view: money in (a paid invoice) or out (a paid delivery note). */
export type Movement = { id: string; direction: "in" | "out"; date: string; net: number; title: string; party: string; siteId: string | null; to: string };

/** Money in and out, newest first: the paid invoices and the paid delivery notes. The net amounts, without VAT. */
export function movements(state: State): Movement[] {
  const income = state.invoices
    .filter((i) => i.status === "paid" && i.paidOn)
    .map((i): Movement => ({ id: `in-${i.id}`, direction: "in", date: i.paidOn!, net: invoiceNet(i), title: i.number, party: i.customer?.name ?? "", siteId: i.quote.projectId, to: `/finance/invoices/${i.id}` }));
  const spent = state.expenses.map((e): Movement => ({ id: `out-${e.id}`, direction: "out", date: e.paidOn, net: e.net, title: e.number, party: e.supplier, siteId: e.site.id, to: `/construction/deliveries/${e.id}` }));
  return [...income, ...spent].sort((a, b) => b.date.localeCompare(a.date));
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

/** Certified measurements are an interim invoice: a draft for the part of the quote they come to. */
on("measurements.certified", ({ projectId, net }) => {
  const billable = store.get().billable.find((b) => b.quote.projectId === projectId);
  if (!billable || billable.quote.net <= 0) return;
  const percent = Math.min(100, Math.round((net / billable.quote.net) * 10000) / 100);
  createInvoice({ projectId, percent, issuedOn: today(), dueOn: addDays(today(), 14) });
});

on("site.changed", ({ site }) => {
  const state = store.get();
  store.set({ ...state, expenses: state.expenses.map((e) => (e.site.id === site.id ? { ...e, site } : e)) });
});

/** A paid delivery note is an expense; a payment taken back removes it. */
on("delivery.paid", ({ deliveryId, site, supplier, number, net, paidOn }) => {
  const state = store.get();
  const rest = state.expenses.filter((e) => e.id !== deliveryId);
  store.set({ ...state, expenses: paidOn ? [{ id: deliveryId, site, supplier, number, net, paidOn }, ...rest] : rest });
});

on("quote.accepted", ({ quote, customer }) => {
  const state = store.get();
  const rest = state.billable.filter((b) => b.quote.projectId !== quote.projectId);
  store.set({ ...state, billable: [{ quote, customer }, ...rest] });
});
