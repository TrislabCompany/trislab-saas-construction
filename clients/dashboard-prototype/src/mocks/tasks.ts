// Module Tasks: small jobs somebody has to do, for a person, a site, or both: "order the scaffolding tags", "call the
// building inspector". Example data. A task keeps the `WorkerRef` of who does it and the `SiteRef` it belongs to, and
// follows their changes; it owns nothing else of those modules.
import { on } from "@/mocks/bus";
import type { SiteRef, WorkerRef } from "@/mocks/contracts";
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
const mlinska: SiteRef = { id: "mlinska-fasada", name: "Fasada, Mlinska 12", address: "Mlinska ulica 12, Vipava" };
const krusnik: SiteRef = { id: "krusnik-pekarna", name: "Preureditev peči, Pekarna Krušnik", address: "Industrijska cona 3, Šempeter" };
const luka: WorkerRef = { id: "w-luka", name: "Luka Kranjc", kind: "employee" };
const maja: WorkerRef = { id: "w-maja", name: "Maja Rupnik", kind: "employee" };
const dejan: WorkerRef = { id: "w-dejan", name: "Dejan Blatnik", kind: "employee" };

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

const tasks: Task[] = [
  task("Order the adhesive for the north wall", luka, mlinska, 2, "open", "high", "Twelve bags, delivered before Thursday."),
  task("Photograph the finished south wall for the investor", maja, mlinska, 1, "doing", "normal"),
  task("Call the chimney sweep for the test run", luka, krusnik, 9, "open", "normal"),
  task("Return the borrowed scaffolding tags", dejan, mlinska, -2, "open", "low"),
  task("Sign the safety instructions sheet", null, null, 5, "open", "high", "Everyone, with the site lead."),
  task("Check the delivery note for the sand", maja, krusnik, -1, "done", "normal"),
];

const store = createStore({ tasks });
export const useTasks = store.use;

export const taskById = (state: { tasks: Task[] }, id: string | undefined) => state.tasks.find((t) => t.id === id);
export const isLate = (t: Task) => t.status !== "done" && t.due !== null && t.due < today();

export function saveTask(input: Omit<Task, "id" | "createdOn" | "doneOn"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("t");
  const previous = state.tasks.find((t) => t.id === id);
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
