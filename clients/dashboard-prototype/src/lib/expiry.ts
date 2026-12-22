// A date that runs out (a registration, a vignette, a work visa) and the days before it the firm wants to be told.
// Assets and HRM each keep their own list of these; this file only holds the arithmetic they share.
import { settingNow } from "@/mocks/settings";
import { daysBetween, newId, today } from "@/mocks/util";

export const newExpiryId = () => newId("x");

export type Expiry = {
  id: string;
  /** Which kind of date this is: a key the module's catalog names ("registration", "workVisa"). */
  kind: string;
  /** The day it runs out. */
  on: string;
  /** How many days before `on` to remind the owner: 30, 7, or any number the person chose. */
  remindDays: number[];
};

/** The reminders every new date starts with: a month and a week before. */
export const DEFAULT_REMINDERS = [30, 7];
/** The same for a date added now: the first reminder is what the setup of Assets says (30, 14 or 7 days), the second is a week before. */
export const defaultReminders = (): number[] => {
  const first = Number(settingNow("assets", "reminderLead"));
  return first > 7 ? [first, 7] : [7];
};
/** The reminders offered as one tap; a person can add any other number of days. */
export const REMINDER_CHOICES = [30, 14, 7, 1];

/** Days until the date: negative when it has passed. */
export const daysUntil = (on: string) => daysBetween(today(), on);

/** Where a date stands: past, due (a reminder day has come, or it is within the earliest one), or fine. */
export type ExpiryState = "expired" | "due" | "ok";
export function stateOf(expiry: Expiry): ExpiryState {
  const days = daysUntil(expiry.on);
  if (days < 0) return "expired";
  const widest = expiry.remindDays.length > 0 ? Math.max(...expiry.remindDays) : 30;
  return days <= widest ? "due" : "ok";
}

/** The earliest date of a list that is not fine, or null. */
export function firstToWatch(expiries: Expiry[]): Expiry | null {
  const watched = expiries.filter((e) => stateOf(e) !== "ok").sort((a, b) => a.on.localeCompare(b.on));
  return watched[0] ?? null;
}

/** The next reminder that is still to come for this date: the day it will be sent, or null when all have passed. */
export function nextReminder(expiry: Expiry): { on: string; daysBefore: number } | null {
  const upcoming = expiry.remindDays
    .map((d) => ({ daysBefore: d, on: new Date(Date.parse(`${expiry.on}T12:00:00`) - d * 86_400_000).toISOString().slice(0, 10) }))
    .filter((r) => r.on >= today())
    .sort((a, b) => a.on.localeCompare(b.on));
  return upcoming[0] ?? null;
}
