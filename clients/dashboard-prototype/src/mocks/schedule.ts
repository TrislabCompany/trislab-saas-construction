// Module Schedule: what is done when, on which site and by whom, over the year, the quarter, the month, the week and the
// day. Example data. A step keeps a `SiteRef`, and the `WorkerRef`s and `AssetRef`s it needs, and follows their changes.
import { on, publish } from "@/mocks/bus";
import type { AssetRef, SiteRef, WorkerRef } from "@/mocks/contracts";
import { addDays, createStore, newId, today } from "@/mocks/util";

/** The wave a step is in: the preparation, the building, the finishing. It colours the step and groups it in a lane. */
export type Wave = "prep" | "build" | "finish";
export const WAVES: Wave[] = ["prep", "build", "finish"];
export type Step = { id: string; title: string; site: SiteRef; wave: Wave; startOn: string; endOn: string; workers: WorkerRef[]; assets: AssetRef[] };

const day = today();
const mlinska: SiteRef = { id: "mlinska-fasada", name: "Fasada, Mlinska 12", address: "Mlinska ulica 12, Vipava" };
const krusnik: SiteRef = { id: "krusnik-pekarna", name: "Preureditev peči, Pekarna Krušnik", address: "Industrijska cona 3, Šempeter" };
const novak: SiteRef = { id: "novak-dozidava", name: "Dozidava, hiša Novak", address: "Vrtna ulica 3, Renče" };
const w = (id: string, name: string, kind: WorkerRef["kind"]): WorkerRef => ({ id, name, kind });
const luka = w("w-luka", "Luka Kranjc", "employee");
const maja = w("w-maja", "Maja Rupnik", "employee");
const dejan = w("w-dejan", "Dejan Blatnik", "employee");
const nika = w("w-nika", "Nika Šinkovec", "student");
const vidmar = w("w-vidmar", "Elektro Vidmar d.o.o.", "subcontractor");
const zorn = w("w-zorn", "Krovstvo Zorn s.p.", "subcontractor");
const scaffold: AssetRef = { id: "a-scaffold", name: "Facade scaffolding set" };
const mixer: AssetRef = { id: "a-mixer", name: "Concrete mixer" };

const step = (title: string, site: SiteRef, wave: Wave, from: number, to: number, workers: WorkerRef[], assets: AssetRef[] = []): Step => ({
  id: newId("st"),
  title,
  site,
  wave,
  startOn: addDays(day, from),
  endOn: addDays(day, to),
  workers,
  assets,
});

const steps: Step[] = [
  step("Scaffolding", mlinska, "prep", -30, -24, [luka, dejan], [scaffold]),
  step("Plaster repair", mlinska, "prep", -24, -14, [maja, dejan]),
  step("Insulation, south and north", mlinska, "build", -14, 10, [luka, maja, dejan, nika], [scaffold]),
  step("Facade plaster and paint", mlinska, "finish", 10, 40, [maja, dejan, nika], [scaffold]),
  step("Remove the scaffolding", mlinska, "finish", 40, 45, [luka, dejan]),
  step("Demolish the old oven", krusnik, "prep", 10, 14, [luka, maja], [mixer]),
  step("Build the new oven", krusnik, "build", 14, 32, [maja, zorn]),
  step("Chimney and electrics", krusnik, "build", 28, 36, [vidmar]),
  step("Test run", krusnik, "finish", 36, 40, [luka]),
  step("Snagging", novak, "finish", -20, -5, [luka, maja]),
];

const store = createStore({ steps });
export const useSchedule = store.use;
export const stepById = (state: { steps: Step[] }, id: string | undefined) => state.steps.find((s) => s.id === id);

export function saveStep(input: Omit<Step, "id"> & { id?: string }): string {
  const id = input.id ?? newId("st");
  const next: Step = { ...input, id };
  const state = store.get();
  store.set({ steps: input.id ? state.steps.map((s) => (s.id === id ? next : s)) : [...state.steps, next] });
  announce(next.site.id);
  return id;
}

export function deleteStep(id: string) {
  const siteId = store.get().steps.find((s) => s.id === id)?.site.id;
  store.set({ steps: store.get().steps.filter((s) => s.id !== id) });
  if (siteId) announce(siteId);
}

/** The first and the last day of what is planned on a site. */
export const spanOf = (steps: Step[], siteId: string) => {
  const own = steps.filter((s) => s.site.id === siteId);
  if (own.length === 0) return null;
  return { startOn: own.reduce((m, s) => (s.startOn < m ? s.startOn : m), own[0]!.startOn), endOn: own.reduce((m, s) => (s.endOn > m ? s.endOn : m), own[0]!.endOn) };
};

function announce(siteId: string) {
  const span = spanOf(store.get().steps, siteId);
  if (span) publish({ type: "schedule.changed", siteId, ...span });
}

/** Moves a whole site by whole days: its start moves, and its end follows because every phase keeps its length. */
export function shiftSite(siteId: string, days: number) {
  if (days === 0) return;
  store.set({ steps: store.get().steps.map((s) => (s.site.id === siteId ? { ...s, startOn: addDays(s.startOn, days), endOn: addDays(s.endOn, days) } : s)) });
  announce(siteId);
}

/** Moves one phase by whole days; its length stays, so its end cannot be dragged on its own. */
export function shiftStep(id: string, days: number) {
  if (days === 0) return;
  const step = store.get().steps.find((s) => s.id === id);
  if (!step) return;
  store.set({ steps: store.get().steps.map((s) => (s.id === id ? { ...s, startOn: addDays(s.startOn, days), endOn: addDays(s.endOn, days) } : s)) });
  announce(step.site.id);
}

on("site.changed", ({ site }) => {
  store.set({ steps: store.get().steps.map((s) => (s.site.id === site.id ? { ...s, site } : s)) });
});
on("worker.changed", ({ worker }) => {
  store.set({ steps: store.get().steps.map((s) => ({ ...s, workers: s.workers.map((x) => (x.id === worker.id ? worker : x)) })) });
});
on("asset.changed", ({ asset }) => {
  store.set({ steps: store.get().steps.map((s) => ({ ...s, assets: s.assets.map((x) => (x.id === asset.id ? asset : x)) })) });
});
