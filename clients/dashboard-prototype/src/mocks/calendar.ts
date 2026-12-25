// Module Schedule, the calendar: the public holidays of Slovenia, which every plan must respect, and the days the whole firm
// is closed (collective leave). Holidays are computed from the year, so they are always right; closures are the firm's own and
// are kept here. Nothing of another module is stored: who is on leave comes from HRM and the page puts the two together.
import { addDays, createStore, newId, today } from "@/mocks/util";

export type HolidayKey =
  | "newYear"
  | "newYear2"
  | "preseren"
  | "easter"
  | "easterMonday"
  | "uprising"
  | "labour"
  | "labour2"
  | "pentecost"
  | "statehood"
  | "assumption"
  | "reformation"
  | "allSaints"
  | "christmas"
  | "independence";
export type Holiday = { date: string; key: HolidayKey; /** Falls on a day that is a day off anyway. */ workFree: boolean };

/** Easter Sunday of a year (the Gregorian computus). */
function easterOf(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const fixed = (year: number, md: string) => `${year}-${md}`;

/** The public holidays of a year, in date order. */
export function holidaysOf(year: number): Holiday[] {
  const easter = easterOf(year);
  const list: [string, HolidayKey][] = [
    [fixed(year, "01-01"), "newYear"],
    [fixed(year, "01-02"), "newYear2"],
    [fixed(year, "02-08"), "preseren"],
    [easter, "easter"],
    [addDays(easter, 1), "easterMonday"],
    [fixed(year, "04-27"), "uprising"],
    [fixed(year, "05-01"), "labour"],
    [fixed(year, "05-02"), "labour2"],
    [addDays(easter, 49), "pentecost"],
    [fixed(year, "06-25"), "statehood"],
    [fixed(year, "08-15"), "assumption"],
    [fixed(year, "10-31"), "reformation"],
    [fixed(year, "11-01"), "allSaints"],
    [fixed(year, "12-25"), "christmas"],
    [fixed(year, "12-26"), "independence"],
  ];
  return list
    .sort((x, y) => x[0].localeCompare(y[0]))
    .map(([date, key]) => ({ date, key, workFree: new Date(`${date}T12:00:00`).getDay() === 0 }));
}

/** The holiday on a date, if any. */
export const holidayOn = (date: string): Holiday | undefined => holidaysOf(Number(date.slice(0, 4))).find((h) => h.date === date);

/** A run of days the whole firm is closed. */
export type Closure = { id: string; from: string; to: string; label: string };

// The firm closes for a week in August and between Christmas and New Year.
const august = `${today().slice(0, 4)}-08-10`;
const closures: Closure[] = [
  { id: "cl0", from: august, to: addDays(august, 4), label: "Kolektivni dopust, poletje" },
  { id: "cl1", from: addDays(today(), 6), to: addDays(today(), 9), label: "Kolektivni dopust, konec leta" },
].sort((a, b) => a.from.localeCompare(b.from));

const store = createStore({ closures });
export const useCalendar = store.use;

export const closureOn = (state: { closures: Closure[] }, date: string) => state.closures.find((c) => c.from <= date && date <= c.to);

export function saveClosure(input: { from: string; to: string; label: string }) {
  store.set({ closures: [...store.get().closures, { id: newId("cl"), ...input }].sort((a, b) => a.from.localeCompare(b.from)) });
}

export function removeClosure(id: string) {
  store.set({ closures: store.get().closures.filter((c) => c.id !== id) });
}

/** Is it a day the firm works: not a weekend, a public holiday or a closure. */
export function isWorkDay(state: { closures: Closure[] }, date: string): boolean {
  const weekday = new Date(`${date}T12:00:00`).getDay();
  return weekday !== 0 && weekday !== 6 && !holidayOn(date) && !closureOn(state, date);
}

/** The working days from `from` to `to`, both included. */
export function workDaysBetween(state: { closures: Closure[] }, from: string, to: string): number {
  let count = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) if (isWorkDay(state, d)) count++;
  return count;
}
