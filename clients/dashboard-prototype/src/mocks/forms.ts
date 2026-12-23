// Module HRM, forms: the papers a firm fills in about its people: a new employee, a student worker, a safety briefing, a
// handover of equipment, and any other form. A template says which fields a form has; a filled form keeps the person it is
// about (as an id and a name) and the values, and is drafted, then signed. Example data.
import { on } from "@/mocks/bus";
import { WORKER } from "@/mocks/scenario";
import { createStore, newId, today, addDays } from "@/mocks/util";

export type FormKind = "newEmployee" | "student" | "safety" | "equipment" | "other";
export type FieldType = "text" | "date" | "area" | "number";
export type FieldKey =
  | "startOn"
  | "job"
  | "address"
  | "taxNumber"
  | "bankAccount"
  | "probationMonths"
  | "emergencyContact"
  | "safetyTrainingOn"
  | "medicalCheckOn"
  | "agency"
  | "studentStatusUntil"
  | "hourlyRate"
  | "hoursLimit"
  | "note"
  | "topic"
  | "givenOn"
  | "givenBy"
  | "item"
  | "handedOn"
  | "returnOn"
  | "subject";
export type FormField = { key: FieldKey; type: FieldType; required?: boolean };

/** The fields of each kind of form; their labels are in the `hrm` catalog under `forms.field.<key>`. */
export const TEMPLATES: Record<FormKind, FormField[]> = {
  newEmployee: [
    { key: "startOn", type: "date", required: true },
    { key: "job", type: "text", required: true },
    { key: "address", type: "text" },
    { key: "taxNumber", type: "text" },
    { key: "bankAccount", type: "text" },
    { key: "probationMonths", type: "number" },
    { key: "emergencyContact", type: "text" },
    { key: "safetyTrainingOn", type: "date" },
    { key: "medicalCheckOn", type: "date" },
  ],
  student: [
    { key: "agency", type: "text", required: true },
    { key: "studentStatusUntil", type: "date", required: true },
    { key: "startOn", type: "date", required: true },
    { key: "hourlyRate", type: "number" },
    { key: "hoursLimit", type: "number" },
    { key: "note", type: "area" },
  ],
  safety: [
    { key: "topic", type: "text", required: true },
    { key: "givenOn", type: "date", required: true },
    { key: "givenBy", type: "text", required: true },
    { key: "note", type: "area" },
  ],
  equipment: [
    { key: "item", type: "text", required: true },
    { key: "handedOn", type: "date", required: true },
    { key: "returnOn", type: "date" },
    { key: "note", type: "area" },
  ],
  other: [
    { key: "subject", type: "text", required: true },
    { key: "note", type: "area", required: true },
  ],
};
export const FORM_KINDS = Object.keys(TEMPLATES) as FormKind[];

export type FilledForm = {
  id: string;
  kind: FormKind;
  workerId: string;
  workerName: string;
  values: Record<string, string>;
  status: "draft" | "signed";
  createdOn: string;
  signedOn: string | null;
};

const day = today();
const forms: FilledForm[] = [
  { id: "fm1", kind: "newEmployee", workerId: WORKER.dejan.id, workerName: WORKER.dejan.name, values: { startOn: addDays(day, -400), job: "Fasader", address: "Cesta v Log 12, Ajdovščina", probationMonths: "3", emergencyContact: "Jelena Jovanović, 041 000 555" }, status: "signed", createdOn: addDays(day, -402), signedOn: addDays(day, -400) },
  { id: "fm2", kind: "student", workerId: WORKER.nika.id, workerName: WORKER.nika.name, values: { agency: "Študentski servis Nova Gorica", studentStatusUntil: addDays(day, 280), startOn: addDays(day, -60), hourlyRate: "7.5" }, status: "draft", createdOn: addDays(day, -60), signedOn: null },
  { id: "fm3", kind: "safety", workerId: WORKER.luka.id, workerName: WORKER.luka.name, values: { topic: "Delo na višini", givenOn: addDays(day, -30), givenBy: "Pooblaščenec za varnost pri delu" }, status: "signed", createdOn: addDays(day, -30), signedOn: addDays(day, -30) },
  { id: "fm4", kind: "equipment", workerId: WORKER.bojan.id, workerName: WORKER.bojan.name, values: { item: "Čelada, rokavice in varovalni pas", handedOn: addDays(day, -120) }, status: "signed", createdOn: addDays(day, -120), signedOn: addDays(day, -120) },
  { id: "fm5", kind: "newEmployee", workerId: WORKER.bojan.id, workerName: WORKER.bojan.name, values: { startOn: addDays(day, -120), job: "Zidar", probationMonths: "3" }, status: "signed", createdOn: addDays(day, -125), signedOn: addDays(day, -120) },
];

const store = createStore({ forms });
export const useForms = store.use;
export const formById = (state: { forms: FilledForm[] }, id: string | undefined) => state.forms.find((f) => f.id === id);

export function saveForm(input: Omit<FilledForm, "id" | "status" | "createdOn" | "signedOn"> & { id?: string }): string {
  const state = store.get();
  const id = input.id ?? newId("fm");
  const previous = state.forms.find((f) => f.id === id);
  const next: FilledForm = { ...input, id, status: previous?.status ?? "draft", createdOn: previous?.createdOn ?? today(), signedOn: previous?.signedOn ?? null };
  store.set({ forms: input.id ? state.forms.map((f) => (f.id === id ? next : f)) : [next, ...state.forms] });
  return id;
}

export function signForm(id: string) {
  store.set({ forms: store.get().forms.map((f) => (f.id === id ? { ...f, status: "signed", signedOn: today() } : f)) });
}

export function deleteForm(id: string) {
  store.set({ forms: store.get().forms.filter((f) => f.id !== id) });
}

on("worker.changed", ({ worker }) => {
  store.set({ forms: store.get().forms.map((f) => (f.workerId === worker.id ? { ...f, workerName: worker.name } : f)) });
});
