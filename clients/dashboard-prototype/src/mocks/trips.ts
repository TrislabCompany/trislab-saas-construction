// Module Trips (potni nalogi): a journey made for a site, such as two workers taking the van to a dealer's warehouse for the
// material the site is short of. It keeps the site, the dealer's warehouse (with the distance, told when the trip was
// written), the workers and the vehicle as snapshots, and the order it fetches, if any. Example data.
import { on } from "@/mocks/bus";
import type { AssetRef, SiteRef, WorkerRef } from "@/mocks/contracts";
import { ASSET, SITE, WORKER } from "@/mocks/scenario";
import { bySite } from "@/mocks/row-access";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type TripStatus = "planned" | "done";
export const TRIP_STATUSES: TripStatus[] = ["planned", "done"];
export type TripStop = { merchantId: string; merchantName: string; warehouseId: string; warehouseName: string; address: string; kmToSite: number | null };
export type Trip = {
  id: string;
  number: string;
  site: SiteRef;
  purpose: string;
  /** The order this trip fetches. */
  orderId: string | null;
  orderNumber: string | null;
  stop: TripStop | null;
  workers: WorkerRef[];
  vehicle: AssetRef | null;
  date: string;
  departAt: string;
  returnAt: string;
  /** Kilometres driven, there and back; the prototype writes the road distance of the warehouse and the site twice. */
  km: number;
  /** Tolls, parking and other costs of the trip, on top of the kilometres. */
  otherCost: number;
  status: TripStatus;
  note: string;
  createdBy: string;
};

/** The price of a driven kilometre, in euro (the usual Slovenian reimbursement). */
export const KM_RATE = 0.43;
export const tripCost = (trip: Pick<Trip, "km" | "otherCost">) => Math.round((trip.km * KM_RATE + trip.otherCost) * 100) / 100;

const day = today();
const site = (key: keyof typeof SITE): SiteRef => ({ id: SITE[key].id, name: SITE[key].name, address: SITE[key].address });

const trips: Trip[] = [
  { id: "tr-mlinska-cement", number: "PN-2026-021", site: site("mlinska"), purpose: "Dvig 5 vreč cementa: delavci so ga pozabili naročiti", orderId: "or-mlinska-cement", orderNumber: "N-2026-014", stop: { merchantId: "mc-gc-vipava", merchantName: "Gradbeni center Vipava d.o.o.", warehouseId: "wh-prodajalna-vipava", warehouseName: "Prodajalna Vipava", address: "Glavni trg 2, Vipava", kmToSite: 0.5 }, workers: [WORKER.dejan, WORKER.bojan], vehicle: ASSET.van, date: addDays(day, 1), departAt: "07:00", returnAt: "08:00", km: 1, otherCost: 0, status: "planned", note: "Naloženo naj bo v kombi še 2 paleti lepila, če jih imajo.", createdBy: "Maja Rupnik" },
  { id: "tr-mlinska-lepilo", number: "PN-2026-017", site: site("mlinska"), purpose: "Dvig lepila in mrežice iz glavnega skladišča", orderId: "or-mlinska-lepilo", orderNumber: "N-2026-012", stop: { merchantId: "mc-gc-vipava", merchantName: "Gradbeni center Vipava d.o.o.", warehouseId: "wh-glavno", warehouseName: "Glavno skladišče", address: "Tovarniška cesta 14, Ajdovščina", kmToSite: 7.9 }, workers: [WORKER.dejan], vehicle: ASSET.truck, date: addDays(day, -6), departAt: "06:30", returnAt: "09:10", km: 15.8, otherCost: 0, status: "done", note: "", createdBy: "Luka Kranjc" },
];

const store = createStore({ trips }, (s) => ({ trips: bySite(s.trips, (x) => x.site.id) }));
export const useTrips = store.use;
type State = ReturnType<typeof store.get>;
export const tripById = (state: State, id: string | undefined) => state.trips.find((x) => x.id === id);
export const tripsOfSite = (state: State, siteId: string) => state.trips.filter((x) => x.site.id === siteId);

export function nextTripNumber(state: State): string {
  const year = new Date().getFullYear();
  const highest = state.trips.reduce((max, x) => (x.number.startsWith(`PN-${year}-`) ? Math.max(max, Number.parseInt(x.number.slice(-3), 10) || 0) : max), 0);
  return `PN-${year}-${String(highest + 1).padStart(3, "0")}`;
}

export function saveTrip(input: Omit<Trip, "id" | "number"> & { id?: string; number?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("tr-");
  const previous = state.trips.find((x) => x.id === id);
  const trip: Trip = { ...input, id, number: input.number ?? previous?.number ?? nextTripNumber(state) };
  store.set({ trips: previous ? state.trips.map((x) => (x.id === id ? trip : x)) : [trip, ...state.trips] });
  return id;
}

export function setTripStatus(id: string, status: TripStatus) {
  store.set({ trips: store.get().trips.map((x) => (x.id === id ? { ...x, status } : x)) });
}

export function deleteTrip(id: string) {
  store.set({ trips: store.get().trips.filter((x) => x.id !== id) });
}

on("site.changed", ({ site: changed }) => {
  store.set({ trips: store.get().trips.map((x) => (x.site.id === changed.id ? { ...x, site: changed } : x)) });
});
on("worker.changed", ({ worker }) => {
  store.set({ trips: store.get().trips.map((x) => ({ ...x, workers: x.workers.map((w) => (w.id === worker.id ? worker : w)) })) });
});
on("asset.changed", ({ asset }) => {
  store.set({ trips: store.get().trips.map((x) => (x.vehicle?.id === asset.id ? { ...x, vehicle: asset } : x)) });
});
