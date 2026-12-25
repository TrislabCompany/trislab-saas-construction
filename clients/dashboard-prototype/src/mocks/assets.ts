// Module Assets: the firm's vehicles, machines and tools, who holds them, the site they are on and the dates they expire
// (registration, vignette, inspection). Example data. It keeps a `WorkerRef` for the holder and a `SiteRef` for the site,
// and follows their changes. A tool is tracked from site to site: each move is a line of its trail.
import { on, publish } from "@/mocks/bus";
import type { AssetRef, SiteRef, WorkerRef } from "@/mocks/contracts";
import { DEFAULT_REMINDERS, daysUntil, type Expiry } from "@/lib/expiry";
import { ASSET, SITE, WORKER } from "@/mocks/scenario";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type AssetKind = "vehicle" | "machine" | "tool";
export type ExpiryKind = "registration" | "vignette" | "inspection" | "calibration" | "service";
/** What can expire on each kind of asset, the first being the one a new asset starts with. */
export const EXPIRY_KINDS: Record<AssetKind, ExpiryKind[]> = {
  vehicle: ["registration", "vignette", "inspection", "service"],
  machine: ["inspection", "service"],
  tool: ["inspection", "calibration", "service"],
};
/** The two lists of the module: the fleet (vehicles and machines) and the tools. */
export type AssetGroup = "fleet" | "tools";
export const GROUP_OF: Record<AssetKind, AssetGroup> = { vehicle: "fleet", machine: "fleet", tool: "tools" };

/** One stop of an asset: it came to `site` on `on` (no site: back in the yard). */
export type Move = { on: string; site: SiteRef | null };

export type Asset = AssetRef & {
  kind: AssetKind;
  /** The plate of a vehicle or the serial number of a machine or tool. */
  identifier: string;
  /** Every date that runs out: a vehicle has a registration and a vignette, each with its own day and reminders. */
  expiries: Expiry[];
  holder: WorkerRef | null;
  site: SiteRef | null;
  trail: Move[];
};

const day = today();
const { mlinska, novak } = SITE;
const { luka, dejan, bojan } = WORKER;
const expiry = (kind: ExpiryKind, inDays: number, remindDays = DEFAULT_REMINDERS): Expiry => ({ id: newId("x"), kind, on: addDays(day, inDays), remindDays });

// Where each one is follows the plan: the scaffolding, the van and the laser are on Mlinska, where the work is; the mixer was
// on the Novak site and is back in the yard until the Krušnik oven is built.
const assets: Asset[] = [
  { ...ASSET.van, kind: "vehicle", identifier: "GO AB-101", expiries: [expiry("registration", 21), expiry("vignette", 55, [30, 7, 1])], holder: luka, site: mlinska, trail: [{ on: addDays(day, -205), site: novak }, { on: addDays(day, -30), site: mlinska }] },
  { ...ASSET.truck, kind: "vehicle", identifier: "GO CD-202", expiries: [expiry("registration", 120), expiry("vignette", 6)], holder: null, site: null, trail: [] },
  { ...ASSET.mixer, kind: "machine", identifier: "SN-5521", expiries: [expiry("inspection", 75)], holder: null, site: null, trail: [{ on: addDays(day, -205), site: novak }, { on: addDays(day, -31), site: null }] },
  { ...ASSET.scaffold, kind: "machine", identifier: "SN-8810", expiries: [expiry("inspection", 9)], holder: dejan, site: mlinska, trail: [{ on: addDays(day, -30), site: mlinska }] },
  { ...ASSET.drill, kind: "tool", identifier: "SN-3301", expiries: [expiry("inspection", 200)], holder: luka, site: null, trail: [{ on: addDays(day, -90), site: novak }, { on: addDays(day, -31), site: null }] },
  { ...ASSET.laser, kind: "tool", identifier: "SN-7742", expiries: [expiry("calibration", -12)], holder: null, site: mlinska, trail: [{ on: addDays(day, -28), site: mlinska }] },
  { ...ASSET.saw, kind: "tool", identifier: "SN-1190", expiries: [], holder: null, site: null, trail: [] },
  { ...ASSET.grinder, kind: "tool", identifier: "SN-2234", expiries: [expiry("inspection", 20, [30, 14, 7])], holder: bojan, site: mlinska, trail: [{ on: addDays(day, -14), site: mlinska }] },
];

const store = createStore({ assets });
export const useAssets = store.use;

export const refOf = ({ id, name }: Asset): AssetRef => ({ id, name });
export const listAssetRefs = (): AssetRef[] => store.get().assets.map(refOf);
export const assetById = (state: { assets: Asset[] }, id: string | undefined) => state.assets.find((a) => a.id === id);
/** Days to the nearest expiry date: negative when it has passed, null when the asset has none. */
export const daysToExpiry = (asset: Asset): number | null => (asset.expiries.length === 0 ? null : Math.min(...asset.expiries.map((e) => daysUntil(e.on))));

export function saveAsset(input: Omit<Asset, "id" | "trail"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("a-");
  const previous = state.assets.find((a) => a.id === id);
  const moved = (previous?.site?.id ?? null) !== (input.site?.id ?? null);
  const trail = [...(previous?.trail ?? []), ...(moved || !previous ? [{ on: today(), site: input.site }] : [])];
  const asset: Asset = { ...input, id, trail: previous || input.site ? trail : [] };
  store.set({ assets: input.id ? state.assets.map((a) => (a.id === id ? asset : a)) : [asset, ...state.assets] });
  publish({ type: "asset.changed", asset: refOf(asset) });
  return id;
}

/** Moves an asset to a site (or back to the yard) and remembers where it was. */
export function moveAsset(id: string, site: SiteRef | null) {
  const state = store.get();
  store.set({ assets: state.assets.map((a) => (a.id === id && (a.site?.id ?? null) !== (site?.id ?? null) ? { ...a, site, trail: [...a.trail, { on: today(), site }] } : a)) });
}

on("worker.changed", ({ worker }) => {
  store.set({ assets: store.get().assets.map((a) => (a.holder?.id === worker.id ? { ...a, holder: worker } : a)) });
});
on("site.changed", ({ site }) => {
  const swap = (s: SiteRef | null) => (s?.id === site.id ? site : s);
  store.set({ assets: store.get().assets.map((a) => ({ ...a, site: swap(a.site), trail: a.trail.map((m) => ({ ...m, site: swap(m.site) })) })) });
});
