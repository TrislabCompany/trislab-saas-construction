// Module Tasks: small jobs somebody has to do, for a person, a site, or both: "order the scaffolding tags", "call the
// building inspector". Example data. A task keeps the `WorkerRef` of who does it and the `SiteRef` it belongs to, and
// follows their changes; it owns nothing else of those modules.
import { on } from "@/mocks/bus";
import type { SiteRef, WorkerRef } from "@/mocks/contracts";
import { SITE, WORKER } from "@/mocks/scenario";
import { bySite, canWriteSite } from "@/mocks/row-access";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type TaskStatus = "open" | "doing" | "done";
export const TASK_STATUSES: TaskStatus[] = ["open", "doing", "done"];
export type TaskPriority = "low" | "normal" | "high";
export const TASK_PRIORITIES: TaskPriority[] = ["low", "normal", "high"];

export type Task = {
  id: string;
  title: string;
  note: string;
  assignee: WorkerRef | null;
  site: SiteRef | null;
  due: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  createdOn: string;
  doneOn: string | null;
};

const day = today();
const { luka, maja, dejan } = WORKER;
const mlinska: SiteRef = SITE.mlinska;
const krusnik: SiteRef = SITE.krusnik;

const task = (title: string, assignee: WorkerRef | null, site: SiteRef | null, due: number | null, status: TaskStatus, priority: TaskPriority, note = ""): Task => ({
  id: newId("t"),
  title,
  note,
  assignee,
  site,
  due: due === null ? null : addDays(day, due),
  status,
  priority,
  createdOn: addDays(day, -5),
  doneOn: status === "done" ? addDays(day, -1) : null,
});

// Each task comes from something that happens in the story: a delay in the diary, a missing pallet on a delivery note, a
// date that runs out on a vehicle or the scaffolding, a site that starts soon.
const tasks: Task[] = [
  task("Naročiti lepilo za izolacijo", luka, mlinska, 2, "open", "high", "Dvanajst vreč, dostava do jutri zvečer: lepilo za jutrišnji dan je še pri dobavitelju."),
  task("Reklamirati manjkajoči paleti robnih profilov", luka, mlinska, 1, "open", "normal", "Dobavnica DN-2077: dve paleti manjkata."),
  task("Fotografirati dokončano južno steno za investitorja", maja, mlinska, 1, "doing", "normal"),
  task("Odpeljati odpadni material s Krušnika", luka, krusnik, 8, "open", "normal", "Pred začetkom rušenja peči mora biti prostor prazen."),
  task("Naročiti pregled odra", dejan, mlinska, 8, "open", "high", "Pregled odra poteče čez devet dni."),
  task("Vrniti izposojene oznake odra", dejan, mlinska, -2, "open", "low"),
  task("Podaljšati registracijo kombija", luka, null, 21, "open", "normal"),
  task("Podpisati list o varnostnih navodilih", null, null, 5, "open", "high", "Vsi, pri vodji gradbišča."),
  task("Preveriti dobavnico za lepilo", maja, mlinska, -1, "done", "normal"),
];

const store = createStore({ tasks }, (s) => ({ tasks: bySite(s.tasks, (x) => x.site?.id) }));
export const useTasks = store.use;

export const taskById = (state: { tasks: Task[] }, id: string | undefined) => state.tasks.find((t) => t.id === id);
export const isLate = (t: Task) => t.status !== "done" && t.due !== null && t.due < today();

export function saveTask(input: Omit<Task, "id" | "createdOn" | "doneOn"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("t");
  const previous = state.tasks.find((t) => t.id === id);
  if (!canWriteSite(input.site?.id)) return id;
  const next: Task = { ...input, id, createdOn: previous?.createdOn ?? today(), doneOn: input.status === "done" ? (previous?.doneOn ?? today()) : null };
  store.set({ tasks: input.id ? state.tasks.map((t) => (t.id === id ? next : t)) : [next, ...state.tasks] });
  return id;
}

export function setTaskStatus(id: string, status: TaskStatus) {
  store.set({ tasks: store.get().tasks.map((t) => (t.id === id ? { ...t, status, doneOn: status === "done" ? today() : null } : t)) });
}

export function deleteTask(id: string) {
  store.set({ tasks: store.get().tasks.filter((t) => t.id !== id) });
}

on("worker.changed", ({ worker }) => {
  store.set({ tasks: store.get().tasks.map((t) => (t.assignee?.id === worker.id ? { ...t, assignee: worker } : t)) });
});
on("site.changed", ({ site }) => {
  store.set({ tasks: store.get().tasks.map((t) => (t.site?.id === site.id ? { ...t, site } : t)) });
});
