// Module Orders (naročila): what a site has to have delivered ("5 bags of cement"), from which dealer, by when, and how far
// it has got: open, in progress, done. An order keeps the id and the name of its site and dealer (snapshots) and nothing
// else of those modules; its documents (photos, delivery notes) are the Files module's, attached at level "order".
// A site and a dealer that change are followed by their events. Example data.
import { on } from "@/mocks/bus";
import type { SiteRef } from "@/mocks/contracts";
import { SITE } from "@/mocks/scenario";
import { bySite } from "@/mocks/row-access";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type OrderStatus = "open" | "inProgress" | "done";
export const ORDER_STATUSES: OrderStatus[] = ["open", "inProgress", "done"];
export type OrderLine = { id: string; description: string; quantity: number; unit: string };
export type Order = {
  id: string;
  number: string;
  site: SiteRef;
  title: string;
  lines: OrderLine[];
  merchant: { id: string; name: string } | null;
  status: OrderStatus;
  createdOn: string;
  neededOn: string | null;
  note: string;
  createdBy: string;
};

const day = today();
const line = (description: string, quantity: number, unit: string): OrderLine => ({ id: newId("ol"), description, quantity, unit });
const ref = (key: keyof typeof SITE): SiteRef => ({ id: SITE[key].id, name: SITE[key].name, address: SITE[key].address });

const orders: Order[] = [
  { id: "or-mlinska-cement", number: "N-2026-014", site: ref("mlinska"), title: "Cement za oder in ometavanje", lines: [line("Cement, vreča 25 kg", 5, "vreč")], merchant: { id: "mc-gc-vipava", name: "Gradbeni center Vipava d.o.o." }, status: "open", createdOn: day, neededOn: addDays(day, 1), note: "Delavci so ga pozabili naročiti; potreben je jutri zjutraj.", createdBy: "Maja Rupnik" },
  { id: "or-mlinska-lepilo", number: "N-2026-012", site: ref("mlinska"), title: "Lepilo in mrežica za fasado", lines: [line("Lepilo za izolacijo, vreča 25 kg", 40, "vreč"), line("Armaturna mrežica, rola", 6, "rol")], merchant: { id: "mc-gc-vipava", name: "Gradbeni center Vipava d.o.o." }, status: "inProgress", createdOn: addDays(day, -9), neededOn: addDays(day, -6), note: "Dostavljeno je bilo 40 vreč lepila; mrežica pride naknadno.", createdBy: "Luka Kranjc" },
  { id: "or-krusnik-armatura", number: "N-2026-013", site: ref("krusnik"), title: "Armatura za temelj peči", lines: [line("Armaturna mreža Q188", 12, "kos"), line("Distančniki", 200, "kos")], merchant: { id: "mc-kovinar", name: "Kovinar trgovina d.o.o." }, status: "open", createdOn: addDays(day, -2), neededOn: addDays(day, 12), note: "", createdBy: "Luka Kranjc" },
  { id: "or-novak-okno", number: "N-2026-009", site: ref("novak"), title: "Tesnila za okna", lines: [line("Tesnilni trak", 6, "rol")], merchant: null, status: "done", createdOn: addDays(day, -20), neededOn: addDays(day, -15), note: "", createdBy: "Maja Rupnik" },
];

const store = createStore({ orders }, (s) => ({ orders: bySite(s.orders, (x) => x.site.id) }));
export const useOrders = store.use;
type State = ReturnType<typeof store.get>;
export const orderById = (state: State, id: string | undefined) => state.orders.find((o) => o.id === id);
export const ordersOfSite = (state: State, siteId: string) => state.orders.filter((o) => o.site.id === siteId);

/** The next number of the year: N-2026-015 after N-2026-014. */
export function nextOrderNumber(state: State): string {
  const year = new Date().getFullYear();
  const highest = state.orders.reduce((max, o) => (o.number.startsWith(`N-${year}-`) ? Math.max(max, Number.parseInt(o.number.slice(-3), 10) || 0) : max), 0);
  return `N-${year}-${String(highest + 1).padStart(3, "0")}`;
}

export function saveOrder(input: Omit<Order, "id" | "number" | "createdOn"> & { id?: string; number?: string; createdOn?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("or-");
  const previous = state.orders.find((o) => o.id === id);
  const order: Order = { ...input, id, number: input.number ?? previous?.number ?? nextOrderNumber(state), createdOn: input.createdOn ?? previous?.createdOn ?? today() };
  store.set({ orders: previous ? state.orders.map((o) => (o.id === id ? order : o)) : [order, ...state.orders] });
  return id;
}

export function setOrderStatus(id: string, status: OrderStatus) {
  store.set({ orders: store.get().orders.map((o) => (o.id === id ? { ...o, status } : o)) });
}

export function deleteOrder(id: string) {
  store.set({ orders: store.get().orders.filter((o) => o.id !== id) });
}

on("site.changed", ({ site }) => {
  store.set({ orders: store.get().orders.map((o) => (o.site.id === site.id ? { ...o, site } : o)) });
});
