// Module Construction, extra works (dodatna dela): work outside the accepted quote. It is written down and priced, sent to
// the investor, and only an approved one is owed to the firm: who approved, when and how is kept with it. Work that cannot
// wait (a danger to people or to the building) may be done before the answer, and still needs it before it is billed.
import { on, publish } from "@/mocks/bus";
import type { CustomerRef } from "@/mocks/contracts";
import { SITE, WORKER } from "@/mocks/scenario";
import { bySite, canWriteSite, rowScope } from "@/mocks/row-access";
import { addDays, createStore, newId, today } from "@/mocks/util";

export type ExtraStatus = "draft" | "sent" | "approved" | "rejected" | "done" | "invoiced";
export const EXTRA_STATUSES: ExtraStatus[] = ["draft", "sent", "approved", "rejected", "done", "invoiced"];
export type ExtraRequester = "investor" | "supervisor" | "architect" | "contractor";
export const EXTRA_REQUESTERS: ExtraRequester[] = ["investor", "supervisor", "architect", "contractor"];
/** How the investor's answer reached the firm. */
export type DecisionChannel = "app" | "signature" | "email";
export const DECISION_CHANNELS: DecisionChannel[] = ["signature", "email", "app"];
export type ExtraLine = { id: string; description: string; quantity: number; unit: string; unitPrice: number };
export type ExtraWork = {
  id: string;
  number: string;
  siteId: string;
  title: string;
  /** Why it is needed. */
  reason: string;
  requestedBy: ExtraRequester;
  lines: ExtraLine[];
  /** Days it moves the end of the work. */
  extraDays: number;
  urgent: boolean;
  status: ExtraStatus;
  createdOn: string;
  createdBy: string;
  sentOn: string | null;
  decidedOn: string | null;
  decidedBy: string;
  channel: DecisionChannel | null;
  decisionNote: string;
  doneOn: string | null;
  invoiceId: string | null;
};

const day = today();
const line = (id: string, description: string, quantity: number, unit: string, unitPrice: number): ExtraLine => ({ id, description, quantity, unit, unitPrice });
const blank = { urgent: false, extraDays: 0, sentOn: null, decidedOn: null, decidedBy: "", channel: null, decisionNote: "", doneOn: null, invoiceId: null } as const;

const extras: ExtraWork[] = [
  {
    ...blank,
    id: "ex-police",
    number: "DD-2026-001",
    siteId: SITE.mlinska.id,
    title: "Zamenjava dotrajanih okenskih polic",
    reason: "Ob odstranitvi starega ometa so se police razsule. Brez menjave fasada ne bi tesnila.",
    requestedBy: "contractor",
    lines: [line("ex1l1", "Aluminijasta okenska polica z montažo", 24, "kos", 62)],
    extraDays: 3,
    status: "approved",
    createdOn: addDays(day, -12),
    createdBy: WORKER.luka.name,
    sentOn: addDays(day, -11),
    decidedOn: addDays(day, -9),
    decidedBy: "Marija Rejec",
    channel: "signature",
  },
  {
    ...blank,
    id: "ex-venec",
    number: "DD-2026-002",
    siteId: SITE.mlinska.id,
    title: "Dodatna izolacija podstrešnega venca",
    reason: "Investitorka želi zapreti toplotni most, ki ga popis del ne zajema.",
    requestedBy: "investor",
    lines: [line("ex2l1", "Izolacija venca, 8 cm, komplet", 46, "m", 28), line("ex2l2", "Podaljšanje najema odra", 1, "pavšal", 320)],
    extraDays: 2,
    status: "sent",
    createdOn: addDays(day, -3),
    createdBy: WORKER.luka.name,
    sentOn: addDays(day, -2),
  },
];

const store = createStore({ extras }, (s) => ({
  // An outside party sees what was sent to them, never a draft with the firm's unfinished prices.
  extras: bySite(s.extras, (x) => x.siteId).filter((x) => rowScope().unrestricted || x.status !== "draft"),
}));
export const useExtras = store.use;
type State = ReturnType<typeof store.get>;

export const extraById = (state: State, id: string | undefined) => state.extras.find((x) => x.id === id);
export const extrasOfSite = (state: State, siteId: string) => state.extras.filter((x) => x.siteId === siteId);
export const extraNet = (extra: Pick<ExtraWork, "lines">) => Math.round(extra.lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0) * 100) / 100;
/** The investor said yes: the amount is owed, whether the work is still ahead, done or billed. */
export const isAgreed = (extra: ExtraWork) => extra.status === "approved" || extra.status === "done" || extra.status === "invoiced";

function patch(id: string, change: (extra: ExtraWork) => Partial<ExtraWork>) {
  store.set({ extras: store.get().extras.map((x) => (x.id === id && canWriteSite(x.siteId) ? { ...x, ...change(x) } : x)) });
}

export type ExtraInput = Pick<ExtraWork, "siteId" | "title" | "reason" | "requestedBy" | "lines" | "extraDays" | "urgent">;

/** A new extra work, or the change of a draft. What the investor has answered is never rewritten. */
export function saveExtra(input: ExtraInput & { id?: string }, createdBy: string): string {
  const state = store.get();
  const previous = extraById(state, input.id);
  if (!canWriteSite(input.siteId) || (previous && previous.status !== "draft")) return "";
  if (previous) {
    patch(previous.id, () => input);
    return previous.id;
  }
  const year = day.slice(0, 4);
  const highest = state.extras.reduce((max, x) => (x.number.startsWith(`DD-${year}-`) ? Math.max(max, Number.parseInt(x.number.slice(-3), 10) || 0) : max), 0);
  const id = newId("ex-");
  const extra: ExtraWork = { ...blank, ...input, id, number: `DD-${year}-${String(highest + 1).padStart(3, "0")}`, status: "draft", createdOn: day, createdBy };
  store.set({ extras: [extra, ...state.extras] });
  return id;
}

export function deleteExtra(id: string) {
  store.set({ extras: store.get().extras.filter((x) => x.id !== id || x.status !== "draft") });
}

export function sendExtra(id: string) {
  patch(id, (x) => (x.status === "draft" && extraNet(x) > 0 ? { status: "sent", sentOn: today() } : {}));
}

/** Back to a draft: withdrawn while it waits, or taken up again after a refusal. */
export function reopenExtra(id: string) {
  patch(id, (x) => (x.status === "sent" || x.status === "rejected" ? { status: "draft", sentOn: null, decidedOn: null, decidedBy: "", channel: null, decisionNote: "" } : {}));
}

/** The investor's answer. An approval moves the end of the work by the days the extra needs. */
export function decideExtra(id: string, answer: "approved" | "rejected", by: { name: string; channel: DecisionChannel; note: string }) {
  const extra = extraById(store.get(), id);
  if (!extra || extra.status !== "sent") return;
  patch(id, (x) => ({ status: answer === "approved" && x.doneOn ? "done" : answer, decidedOn: today(), decidedBy: by.name, channel: by.channel, decisionNote: by.note }));
  if (answer === "approved" && extra.extraDays > 0) publish({ type: "extra.approved", siteId: extra.siteId, extraDays: extra.extraDays });
}

/** The work is finished. Urgent work may be finished while the answer is still awaited. */
export function finishExtra(id: string) {
  patch(id, (x) => {
    if (x.status === "approved") return { status: "done", doneOn: today() };
    if (x.urgent && (x.status === "draft" || x.status === "sent")) return { doneOn: today() };
    return {};
  });
}

/** Asks Finance for the invoice of an approved and finished extra work; Finance answers with the invoice's id. */
export function billExtra(id: string, projectId: string, projectName: string, customer: CustomerRef | null) {
  const extra = extraById(store.get(), id);
  if (!extra || extra.status !== "done") return;
  publish({ type: "extra.billed", extraId: id, projectId, projectName, customer, title: `${extra.number}, ${extra.title}`, net: extraNet(extra) });
}

on("extra.invoiced", ({ extraId, invoiceId }) => patch(extraId, () => ({ status: "invoiced", invoiceId })));
