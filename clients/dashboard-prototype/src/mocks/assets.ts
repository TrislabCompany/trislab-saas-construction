// Module Assets: the firm's vehicles, machines and tools, who holds them, the site they are on and the date they expire.
// Example data. It keeps a `WorkerRef` for the holder and a `SiteRef` for the site, and follows their changes.
import { on, publish } from "@/mocks/bus";
import type { AssetRef, SiteRef, WorkerRef } from "@/mocks/contracts";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type AssetKind = "vehicle" | "machine" | "tool";
export type ExpiryKind = "registration" | "inspection" | "calibration" | "service";
export const EXPIRY_KINDS: ExpiryKind[] = ["registration", "inspection", "calibration", "service"];
/** The two lists of the module: the fleet (vehicles and machines) and the tools. */
export type AssetGroup = "fleet" | "tools";
export const GROUP_OF: Record<AssetKind, AssetGroup> = { vehicle: "fleet", machine: "fleet", tool: "tools" };

export type Asset = AssetRef & {
  kind: AssetKind;
  /** The plate of a vehicle or the serial number of a machine or tool. */
  identifier: string;
  /** What expires on `expiresOn`. */
  expires: ExpiryKind;
  expiresOn: string | null;
  holder: WorkerRef | null;
  site: SiteRef | null;
};

const day = today();
const assets: Asset[] = [
  { id: "a-van", kind: "vehicle", name: "Van, white", identifier: "GO XX-101", expires: "registration", expiresOn: addDays(day, 21), holder: { id: "w-luka", name: "Luka Kranjc", kind: "employee" }, site: { id: "mlinska-fasada", name: "Fasada, Mlinska 12", address: "Mlinska ulica 12, Vipava" } },
  { id: "a-truck", kind: "vehicle", name: "Tipper truck", identifier: "GO XX-202", expires: "registration", expiresOn: addDays(day, 120), holder: null, site: null },
  { id: "a-mixer", kind: "machine", name: "Concrete mixer", identifier: "SN-5521", expires: "inspection", expiresOn: addDays(day, 75), holder: null, site: { id: "krusnik-pekarna", name: "Preureditev peči, Pekarna Krušnik", address: "Industrijska cona 3, Šempeter" } },
  { id: "a-scaffold", kind: "machine", name: "Facade scaffolding set", identifier: "SN-8810", expires: "inspection", expiresOn: addDays(day, 9), holder: { id: "w-dejan", name: "Dejan Blatnik", kind: "employee" }, site: { id: "mlinska-fasada", name: "Fasada, Mlinska 12", address: "Mlinska ulica 12, Vipava" } },
  { id: "a-drill", kind: "tool", name: "Hammer drill", identifier: "SN-3301", expires: "inspection", expiresOn: addDays(day, 200), holder: { id: "w-maja", name: "Maja Rupnik", kind: "employee" }, site: null },
  { id: "a-laser", kind: "tool", name: "Rotating laser level", identifier: "SN-7742", expires: "calibration", expiresOn: addDays(day, -12), holder: null, site: null },
  { id: "a-saw", kind: "tool", name: "Tile saw", identifier: "SN-1190", expires: "inspection", expiresOn: null, holder: null, site: null },
];

const store = createStore({ assets });
export const useAssets = store.use;

export const refOf = ({ id, name }: Asset): AssetRef => ({ id, name });
export const listAssetRefs = (): AssetRef[] => store.get().assets.map(refOf);
export const assetById = (state: { assets: Asset[] }, id: string | undefined) => state.assets.find((a) => a.id === id);
/** Days to the expiry date: negative when it has passed, null without one. */
export const daysToExpiry = (asset: Asset) => (asset.expiresOn ? Math.round((Date.parse(asset.expiresOn) - Date.parse(today())) / 86_400_000) : null);

export function saveAsset(input: Omit<Asset, "id"> & { id?: string }): string {
  const id = input.id ?? newId("a-");
  const asset: Asset = { ...input, id };
  const state = store.get();
  store.set({ assets: input.id ? state.assets.map((a) => (a.id === id ? asset : a)) : [asset, ...state.assets] });
  publish({ type: "asset.changed", asset: refOf(asset) });
  return id;
}

on("worker.changed", ({ worker }) => {
  store.set({ assets: store.get().assets.map((a) => (a.holder?.id === worker.id ? { ...a, holder: worker } : a)) });
});
on("site.changed", ({ site }) => {
  store.set({ assets: store.get().assets.map((a) => (a.site?.id === site.id ? { ...a, site } : a)) });
});
