// Module Finance: the invoices the firm issues, and a light balance sheet (aktiva and pasiva). Example data. An invoice
// keeps a `CustomerRef` and a `QuoteRef` (the project and the amounts, not the quote's lines) and follows the customer's
// changes; an accepted quote reaches it as an event and waits here to be invoiced.
import { on, publish } from "@/mocks/bus";
import type { CustomerRef, QuoteRef, SiteRef } from "@/mocks/contracts";
import { CUSTOMER, DELIVERY_SEED, INVOICE_SEED, NEXT_INVOICE_NUMBER, SITE, invoiceDueOn, invoiceIssuedOn, invoicePaidOn, paidDate, quoteRefOf, type JobKey } from "@/mocks/scenario";
import { bySite, staffOnly } from "@/mocks/row-access";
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
  /** An invoice for an extra work (its number and name): its amount is that work's own, not a part of the quote. */
  extra?: string;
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

// What Finance knows of a job: the amounts of its accepted quote and the customer. The numbers are the quote's own.
const jobOf = (key: JobKey) => ({ quote: quoteRefOf(key), customer: CUSTOMER[key] });
const mlinska = jobOf("mlinska");
const krusnik = jobOf("krusnik");

const invoices: Invoice[] = INVOICE_SEED.map((i) => ({
  id: i.id,
  number: i.number,
  customer: CUSTOMER[i.job],
  quote: quoteRefOf(i.job),
  percent: i.percent,
  issuedOn: invoiceIssuedOn(i),
  dueOn: invoiceDueOn(i),
  status: i.paidAgo === null ? "sent" : "paid",
  paidOn: invoicePaidOn(i),
}));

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

// What Construction published when these delivery notes were paid (the ids are its delivery notes).
const expenses: Expense[] = DELIVERY_SEED.flatMap((d) => {
  const paidOn = paidDate(d);
  return paidOn ? [{ id: d.id, site: SITE[d.site], supplier: d.supplier, number: d.number, net: d.amount, paidOn }] : [];
});

// An outside party sees the invoices and expenses of their sites; the firm's balance sheet is the firm's own.
const store = createStore({ invoices, billable: [mlinska, krusnik] as Billable[], balance, expenses }, (s) => ({
  invoices: bySite(s.invoices, (x) => x.quote.projectId),
  billable: bySite(s.billable, (x) => x.quote.projectId),
  balance: staffOnly(s.balance),
  expenses: bySite(s.expenses, (x) => x.site.id),
}));
export const useFinance = store.use;
type State = ReturnType<typeof store.get>;

export const invoiceById = (state: State, id: string | undefined) => state.invoices.find((i) => i.id === id);
export const invoiceNet = (i: Invoice) => Math.round(i.quote.net * i.percent) / 100;
export const invoiceTotal = (i: Invoice) => Math.round(i.quote.total * i.percent) / 100;
/** The share of a quote already invoiced, in percent. */
export const invoicedPercent = (state: State, projectId: string) => state.invoices.filter((i) => i.quote.projectId === projectId && !i.extra).reduce((sum, i) => sum + i.percent, 0);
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

const nextInvoiceNumber = (state: State) => `${today().slice(0, 4)}-${String(NEXT_INVOICE_NUMBER - INVOICE_SEED.length + state.invoices.length).padStart(4, "0")}`;

export function createInvoice(input: { projectId: string; percent: number; issuedOn: string; dueOn: string }): string | null {
  const state = store.get();
  const billable = state.billable.find((b) => b.quote.projectId === input.projectId);
  if (!billable) return null;
  const id = newId("i");
  const number = nextInvoiceNumber(state);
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

/** An approved and finished extra work is a draft invoice of its own. */
on("extra.billed", ({ extraId, projectId, projectName, customer, title, net }) => {
  const state = store.get();
  const id = newId("i");
  const vat = Math.round(net * VAT * 100) / 100;
  const quote: QuoteRef = { projectId, projectName, version: 0, net, vat, total: Math.round((net + vat) * 100) / 100 };
  const invoice: Invoice = { id, number: nextInvoiceNumber(state), customer, quote, percent: 100, extra: title, issuedOn: today(), dueOn: addDays(today(), 14), status: "draft", paidOn: null };
  store.set({ ...state, invoices: [invoice, ...state.invoices] });
  publish({ type: "extra.invoiced", extraId, invoiceId: id });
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
