import { createStore } from "@/mocks/util";

// The settings of each module: which of its optional pages are on, and the few rules and defaults that change how its
// features behave. Every module has its own page for them (`/<module>/settings`), drawn from this one list, and every
// field here is read by the feature it names: a setting that nothing reads does not belong in the list.
//
// Shared with the other mock files like `bus.ts` is, because a setting is read by pages and by `lib/`, never reaching
// into another module's data. In the product each module keeps its own settings in its own table (tenant-wide, with an
// audit trail); the owner and a role given the right change them.

export type SettingsModule = "overview" | "crm" | "quotes" | "construction" | "schedule" | "hrm" | "assets" | "finance";
export const SETTINGS_MODULES: SettingsModule[] = ["overview", "crm", "quotes", "construction", "schedule", "hrm", "assets", "finance"];

type Base = { key: string; group: "features" | "behaviour" };
/** A switch. With `route`, it turns a whole page of the module on or off: the menu item goes and the address says so. */
export type SwitchField = Base & { kind: "switch"; default: boolean; route?: string };
export type NumberField = Base & { kind: "number"; default: number; min: number; max: number; unit?: "days" | "hours" | "percent" };
export type ChoiceField = Base & { kind: "choice"; default: string; options: string[] };
export type Field = SwitchField | NumberField | ChoiceField;

const feature = (key: string, route: string, on = true): SwitchField => ({ key, group: "features", kind: "switch", default: on, route });
const toggle = (key: string, on = true, group: Base["group"] = "behaviour"): SwitchField => ({ key, group, kind: "switch", default: on });
const number = (key: string, def: number, min: number, max: number, unit?: NumberField["unit"]): NumberField => ({ key, group: "behaviour", kind: "number", default: def, min, max, unit });
const choice = (key: string, def: string, options: string[]): ChoiceField => ({ key, group: "behaviour", kind: "choice", default: def, options });

export const SCHEMA: Record<SettingsModule, Field[]> = {
  overview: [toggle("quick", true, "features"), toggle("tasks", true, "features"), toggle("money", true, "features"), toggle("team", true, "features"), toggle("sites", true, "features")],
  crm: [feature("enquiries", "/crm/enquiries"), feature("contracts", "/crm/contracts"), choice("contractKind", "works", ["works", "supply", "subcontract", "framework"])],
  quotes: [choice("validDays", "30", ["15", "30", "60"])],
  construction: [
    feature("deliveries", "/construction/deliveries"),
    feature("defects", "/construction/defects"),
    feature("measurements", "/construction/measurements"),
    feature("tasks", "/construction/tasks"),
    number("taskDueDays", 7, 0, 60, "days"),
  ],
  schedule: [feature("calendar", "/schedule/calendar"), choice("view", "month", ["week", "month", "quarter", "year"]), toggle("conflicts")],
  hrm: [
    feature("subcontractors", "/hrm/subcontractors"),
    feature("students", "/hrm/students"),
    feature("leave", "/hrm/leave"),
    feature("payroll", "/hrm/payroll"),
    feature("forms", "/hrm/forms"),
    feature("announcements", "/hrm/announcements"),
    feature("chat", "/hrm/chat"),
    number("workdayHours", 8, 1, 12, "hours"),
    number("leaveDays", 20, 0, 60, "days"),
    toggle("leaveApproval"),
  ],
  assets: [feature("tools", "/assets/tools"), choice("reminderLead", "30", ["30", "14", "7"])],
  finance: [feature("balanceSheet", "/finance/balance-sheet"), number("invoiceDueDays", 14, 0, 90, "days"), number("invoiceFirstPercent", 30, 1, 100, "percent")],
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

/** The switch that turns the page at `path` off, when there is one and it is off. Read by the menu and by the route. */
export function featureOff(state: State, path: string): { module: SettingsModule; key: string } | null {
  for (const module of SETTINGS_MODULES) {
    for (const field of SCHEMA[module]) {
      if (field.kind === "switch" && field.route && (path === field.route || path.startsWith(`${field.route}/`)) && valueOf(state, module, field.key) === false) return { module, key: field.key };
    }
  }
  return null;
}
export const featureOffNow = (path: string) => featureOff(store.get(), path);
