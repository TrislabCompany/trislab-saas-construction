// Module Schedule: what is done when, on which site and by whom, over the year, the quarter, the month, the week and the
// day. Example data. A step keeps a `SiteRef`, and the `WorkerRef`s and `AssetRef`s it needs, and follows their changes.
import { on, publish } from "@/mocks/bus";
import type { AssetRef, SiteRef, WorkerRef } from "@/mocks/contracts";
import { ASSET, SITE, STEP_SEED, WORKER, stepDates } from "@/mocks/scenario";
import { bySite } from "@/mocks/row-access";
import { addDays, createStore, newId } from "@/mocks/util";

/** The wave a step is in: the preparation, the building, the finishing. It colours the step and groups it in a lane. */
export type Wave = "prep" | "build" | "finish";
export const WAVES: Wave[] = ["prep", "build", "finish"];
export type Step = { id: string; title: string; site: SiteRef; wave: Wave; startOn: string; endOn: string; workers: WorkerRef[]; assets: AssetRef[] };

// The steps of the demo's story (scenario.ts): the plan of every site, from the finished ones to the one that starts soon.
const steps: Step[] = STEP_SEED.map((s) => ({
  id: s.id,
  title: s.title,
  site: SITE[s.site],
  wave: s.wave,
  ...stepDates(s),
  workers: s.workers.map((key) => WORKER[key]),
  assets: (s.assets ?? []).map((key) => ASSET[key]),
}));

const store = createStore({ steps }, (s) => ({ steps: bySite(s.steps, (x) => x.site.id) }));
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
