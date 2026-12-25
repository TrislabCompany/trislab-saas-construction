import { createStore } from "@/mocks/util";

// The settings of each module: which of its optional pages are on, and the few rules and defaults that change how its
// features behave. Every module has its own page for them (`/<module>/settings`), drawn from this one list, and every
// field here is read by the feature it names: a setting that nothing reads does not belong in the list.
//
// Shared with the other mock files like `bus.ts` is, because a setting is read by pages and by `lib/`, never reaching
// into another module's data. In the product each module keeps its own settings in its own table (tenant-wide, with an
// audit trail); the owner and a role given the right change them.

export type SettingsModule = "crm" | "quotes" | "construction" | "schedule" | "hrm" | "assets" | "finance";
export const SETTINGS_MODULES: SettingsModule[] = ["crm", "quotes", "construction", "schedule", "hrm", "assets", "finance"];

type Base = { key: string };
/** A switch. Which pages and blocks a person sees is not a setting: it follows their permissions. */
export type SwitchField = Base & { kind: "switch"; default: boolean };
export type NumberField = Base & { kind: "number"; default: number; min: number; max: number; unit?: "days" | "hours" | "percent" };
export type ChoiceField = Base & { kind: "choice"; default: string; options: string[] };
export type Field = SwitchField | NumberField | ChoiceField;

const toggle = (key: string, on = true): SwitchField => ({ key, kind: "switch", default: on });
const number = (key: string, def: number, min: number, max: number, unit?: NumberField["unit"]): NumberField => ({ key, kind: "number", default: def, min, max, unit });
const choice = (key: string, def: string, options: string[]): ChoiceField => ({ key, kind: "choice", default: def, options });

export const SCHEMA: Record<SettingsModule, Field[]> = {
  crm: [choice("contractKind", "works", ["works", "supply", "subcontract", "framework"])],
  quotes: [choice("validDays", "30", ["15", "30", "60"])],
  construction: [number("taskDueDays", 7, 0, 60, "days")],
  schedule: [choice("view", "month", ["week", "month", "quarter", "year"]), toggle("conflicts")],
  hrm: [number("workdayHours", 8, 1, 12, "hours"), number("leaveDays", 20, 0, 60, "days"), toggle("leaveApproval")],
  assets: [choice("reminderLead", "30", ["30", "14", "7"])],
  finance: [number("invoiceDueDays", 14, 0, 90, "days"), number("invoiceFirstPercent", 30, 1, 100, "percent")],
};

export type Value = boolean | number | string;
type State = { values: Record<string, Value> };
const store = createStore<State>({ values: {} });
export const useSettings = store.use;

const id = (module: SettingsModule, key: string) => `${module}.${key}`;
export const fieldOf = (module: SettingsModule, key: string): Field => {
  const field = SCHEMA[module].find((f) => f.key === key);
  if (!field) throw new Error(`No setting ${module}.${key}`);
  return field;
};

/** The value of a setting: what the owner chose, or its default. */
export function valueOf(state: State, module: SettingsModule, key: string): Value {
  return state.values[id(module, key)] ?? fieldOf(module, key).default;
}
export const settingNow = (module: SettingsModule, key: string): Value => valueOf(store.get(), module, key);
export const isOn = (state: State, module: SettingsModule, key: string): boolean => valueOf(state, module, key) === true;
export const numberOf = (state: State, module: SettingsModule, key: string): number => Number(valueOf(state, module, key));

export function setSetting(module: SettingsModule, key: string, value: Value) {
  store.set({ values: { ...store.get().values, [id(module, key)]: value } });
}

export function resetModule(module: SettingsModule) {
  const rest = Object.fromEntries(Object.entries(store.get().values).filter(([k]) => !k.startsWith(`${module}.`)));
  store.set({ values: rest });
}

export const changedIn = (state: State, module: SettingsModule) => SCHEMA[module].filter((f) => state.values[id(module, f.key)] !== undefined && state.values[id(module, f.key)] !== f.default).length;

