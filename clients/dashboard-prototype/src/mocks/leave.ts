// Module HRM, leave and pay: a person's yearly leave, the requests for it, and what a person is paid per hour. Example data
// (invented figures). A request keeps the person's id and name as a snapshot; the days it takes are counted by the page that
// writes it, with the firm's calendar (public holidays and collective leave are not taken from a person's leave).
import { on } from "@/mocks/bus";
import { settingNow } from "@/mocks/settings";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type LeaveKind = "annual" | "sick" | "study" | "unpaid";
export const LEAVE_KINDS: LeaveKind[] = ["annual", "sick", "study", "unpaid"];
export type LeaveStatus = "pending" | "approved" | "rejected";
export type LeaveRequest = {
  id: string;
  workerId: string;
  workerName: string;
  kind: LeaveKind;
  from: string;
  to: string;
  /** Working days the request takes, counted when it was made. */
  days: number;
  status: LeaveStatus;
  note: string;
  requestedOn: string;
};

/** The days of annual leave a person has in a year. */
const entitlement: Record<string, number> = { "w-luka": 25, "w-maja": 22, "w-dejan": 20 };
/** The gross pay of an hour, in euro. */
const rates: Record<string, number> = { "w-luka": 16.5, "w-maja": 13, "w-dejan": 12, "w-nika": 7.5 };

const day = today();
const request = (workerId: string, workerName: string, kind: LeaveKind, from: number, length: number, days: number, status: LeaveStatus, note = ""): LeaveRequest => ({
  id: newId("lv"),
  workerId,
  workerName,
  kind,
  from: addDays(day, from),
  to: addDays(day, from + length - 1),
  days,
  status,
  note,
  requestedOn: addDays(day, Math.min(from, 0) - 10),
});

const requests: LeaveRequest[] = [
  request("w-maja", "Maja Rupnik", "annual", 20, 5, 3, "approved", "Family trip"),
  request("w-dejan", "Dejan Blatnik", "annual", 30, 4, 4, "pending", "Visit home"),
  request("w-luka", "Luka Kranjc", "sick", -12, 3, 3, "approved"),
  request("w-nika", "Nika Šinkovec", "study", 14, 2, 2, "pending", "Exams"),
];

type State = { requests: LeaveRequest[]; entitlement: Record<string, number>; rates: Record<string, number> };
const store = createStore<State>({ requests, entitlement, rates });
export const useLeave = store.use;

export const requestsOf = (state: State, workerId: string) => state.requests.filter((r) => r.workerId === workerId);
/** Annual leave a person has taken (approved) in a year. */
export const takenIn = (state: State, workerId: string, year: number) =>
  state.requests.filter((r) => r.workerId === workerId && r.kind === "annual" && r.status === "approved" && r.from.startsWith(String(year))).reduce((sum, r) => sum + r.days, 0);
export const leftIn = (state: State, workerId: string, year: number) => (state.entitlement[workerId] ?? 0) - takenIn(state, workerId, year);
/** Approved leave that covers a date. */
export const onLeave = (state: State, date: string) => state.requests.filter((r) => r.status === "approved" && r.from <= date && date <= r.to);

export function saveRequest(input: Omit<LeaveRequest, "id" | "status" | "requestedOn">) {
  // The setup of HRM: when leave needs no approval, a request counts as approved as soon as it is made.
  const status: LeaveStatus = settingNow("hrm", "leaveApproval") === false ? "approved" : "pending";
  store.set({ ...store.get(), requests: [{ ...input, id: newId("lv"), status, requestedOn: today() }, ...store.get().requests] });
}

export function decideRequest(id: string, status: LeaveStatus) {
  store.set({ ...store.get(), requests: store.get().requests.map((r) => (r.id === id ? { ...r, status } : r)) });
}

export function cancelRequest(id: string) {
  store.set({ ...store.get(), requests: store.get().requests.filter((r) => r.id !== id) });
}

export function setEntitlement(workerId: string, days: number) {
  store.set({ ...store.get(), entitlement: { ...store.get().entitlement, [workerId]: days } });
}

export function setRate(workerId: string, hourly: number) {
  store.set({ ...store.get(), rates: { ...store.get().rates, [workerId]: hourly } });
}

on("worker.changed", ({ worker }) => {
  store.set({ ...store.get(), requests: store.get().requests.map((r) => (r.workerId === worker.id ? { ...r, workerName: worker.name } : r)) });
});
