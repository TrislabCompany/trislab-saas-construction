// Module Chat: conversations, each in a tab of its own. A conversation has a name, the groups of the firm that are in it
// and the people added by name (employees, subcontractors, students, and people outside the firm: the investor, an
// architect, a dealer's contact). Every site starts with two: the crew (the owners, the site leads and the workers) and the
// investor's (the owners and the investor, so only the group of owners reads it). Anyone who may chat can open more tabs
// and put in whom they like. The module keeps the id and the name of each person and nothing else of the people; who
// may read a conversation is decided where it is shown (components/chat-tabs.tsx). The framework has no chat module yet,
// so this is the candidate to build there.
import { CUSTOMER, WORKER } from "@/mocks/scenario";
import { canSeeSite } from "@/mocks/row-access";
import { createStore, newId } from "@/mocks/util";

export type ParticipantKind = "employee" | "subcontractor" | "student" | "customer" | "architect" | "engineer" | "merchant";
export type Participant = { id: string; name: string; kind: ParticipantKind };
export type ConversationKind = "crew" | "investor" | "merchant" | "custom";
export type Conversation = {
  id: string;
  title: string;
  /** What it is about: the id of a site (and its project) or of a dealer; null for the firm's own. */
  scope: string | null;
  /** The groups of the firm (ids of Identity's groups) whose members are in it. */
  groupIds: string[];
  /** The people added by name. */
  members: Participant[];
  kind: ConversationKind;
  createdBy: string;
};
export type Author = { id: string; name: string };
export type Message = { id: string; channel: string; author: Author; at: string; text: string };

/** The groups of the firm the default conversations are made for (the ids of the seed of prototype/access.ts). */
export const OWNERS_GROUP = "g-uprava";
export const LEADS_GROUP = "g-vodje";
export const CREW_GROUP = "g-teren";
export const CREW_GROUPS = [OWNERS_GROUP, LEADS_GROUP, CREW_GROUP];

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const { luka, maja, dejan } = WORKER;
const person = (id: string, name: string, kind: ParticipantKind): Participant => ({ id, name, kind });
const investor = person(CUSTOMER.mlinska.id, CUSTOMER.mlinska.name, "customer");
const architect = person("eng-1", "Zala Kocjan", "architect");
const asAuthor = (p: Participant): Author => ({ id: p.id, name: p.name });
const msg = (channel: string, author: Author, ago: number, text: string): Message => ({ id: newId("m"), channel, author, at: minutesAgo(ago), text });

const conversations: Conversation[] = [
  { id: "c-crew", title: "Ekipa", scope: null, groupIds: CREW_GROUPS, members: [], kind: "crew", createdBy: "u-luka" },
  { id: "c-mlinska-crew", title: "Ekipa: Fasada, Mlinska 12", scope: "mlinska-fasada", groupIds: CREW_GROUPS, members: [], kind: "crew", createdBy: "u-luka" },
  { id: "c-mlinska-investor", title: "Investitor: Fasada, Mlinska 12", scope: "mlinska-fasada", groupIds: [OWNERS_GROUP], members: [investor], kind: "investor", createdBy: "u-luka" },
  { id: "c-mlinska-architect", title: "Arhitektka: Fasada, Mlinska 12", scope: "mlinska-fasada", groupIds: [OWNERS_GROUP, LEADS_GROUP], members: [architect], kind: "custom", createdBy: "u-luka" },
  { id: "c-luka-maja", title: "Luka in Maja", scope: null, groupIds: [], members: [person(luka.id, luka.name, "employee"), person(maja.id, maja.name, "employee")], kind: "custom", createdBy: "u-luka" },
];

const messages: Message[] = [
  msg("c-crew", luka, 2900, "Nova varnostna navodila veljajo na vseh gradbiščih. Preberite jih med datotekami."),
  msg("c-crew", maja, 2870, "Prebrano. Čelade za študente so v kombiju."),
  msg("c-crew", luka, 400, "Oder na Mlinski bo pregledan v četrtek. Do takrat nihče ne dela na njem."),
  msg("c-luka-maja", maja, 190, "Ali lahko jutri odneseš vrtalno kladivo na Mlinsko?"),
  msg("c-luka-maja", luka, 170, "Ja, že je v kombiju."),
  msg("c-mlinska-crew", luka, 600, "Začnemo ob sedmih. Lepilo pride ob devetih."),
  msg("c-mlinska-crew", dejan, 580, "Oder je na južni strani pripravljen."),
  msg("c-mlinska-crew", maja, 300, "Fotografija drugega nadstropja je v dnevniku."),
  msg("c-mlinska-investor", asAuthor(investor), 1500, "Kdaj bomo lahko videli dokončano južno steno?"),
  msg("c-mlinska-investor", luka, 1450, "Južna stena bo gotova do konca prihodnjega tedna. Poslali vam bomo fotografije."),
  msg("c-mlinska-architect", asAuthor(architect), 2000, "V načrtu sem spremenila barvo sokla, revizija C. Uporabite to."),
  msg("c-mlinska-architect", luka, 1900, "Razumem, barvo naročimo še danes."),
];

// A restricted person sees the conversations about their sites, and the firm's own ones they are a member of (isIn).
const store = createStore({ conversations, messages }, (s) => {
  const kept = s.conversations.filter((c) => c.scope === null || canSeeSite(c.scope));
  const ids = new Set(kept.map((c) => c.id));
  return { conversations: kept, messages: s.messages.filter((m) => ids.has(m.channel)) };
});
export const useChat = store.use;
type State = ReturnType<typeof store.get>;

export const conversationById = (state: State, id: string | null | undefined) => state.conversations.find((c) => c.id === id);
export const messagesOf = (state: { messages: Message[] }, channel: string) => state.messages.filter((m) => m.channel === channel).sort((a, b) => a.at.localeCompare(b.at));
export const lastOf = (state: { messages: Message[] }, channel: string) => messagesOf(state, channel).at(-1);

export function send(channel: string, author: Author, text: string) {
  const trimmed = text.trim();
  if (trimmed === "") return;
  store.set({ ...store.get(), messages: [...store.get().messages, { id: newId("m"), channel, author, at: new Date().toISOString(), text: trimmed }] });
}

/** Opens a new conversation (a new tab) with the people the creator put in. */
export function createConversation(input: { title: string; scope: string | null; members: Participant[]; groupIds?: string[]; createdBy: string; kind?: ConversationKind }): string {
  const id = newId("c-");
  const state = store.get();
  store.set({ ...state, conversations: [...state.conversations, { id, title: input.title, scope: input.scope, groupIds: input.groupIds ?? [], members: input.members, kind: input.kind ?? "custom", createdBy: input.createdBy }] });
  return id;
}

/** Changes the name and the people of a conversation. */
export function updateConversation(id: string, patch: Partial<Pick<Conversation, "title" | "members" | "groupIds">>) {
  const state = store.get();
  store.set({ ...state, conversations: state.conversations.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
}

/** Closes a tab: the conversation and its messages are removed. The default ones (the crew, the investor's) stay. */
export function closeConversation(id: string) {
  const state = store.get();
  if (state.conversations.find((c) => c.id === id)?.kind !== "custom") return;
  store.set({ conversations: state.conversations.filter((c) => c.id !== id), messages: state.messages.filter((m) => m.channel !== id) });
}

/**
 * Every site has its two default conversations, made the first time the site is looked at: the crew (the owners, the site
 * leads and the workers) and, when the site has an investor, theirs (the group of owners and the investor).
 */
export function ensureSiteChats(site: { scope: string; name: string; customer: { id: string; name: string } | null }) {
  const state = store.get();
  const has = (kind: ConversationKind) => state.conversations.some((c) => c.scope === site.scope && c.kind === kind);
  const added: Conversation[] = [];
  if (!has("crew")) added.push({ id: `c-${site.scope}-crew`, title: `Ekipa: ${site.name}`, scope: site.scope, groupIds: CREW_GROUPS, members: [], kind: "crew", createdBy: "system" });
  if (site.customer && !has("investor")) added.push({ id: `c-${site.scope}-investor`, title: `Investitor: ${site.name}`, scope: site.scope, groupIds: [OWNERS_GROUP], members: [person(site.customer.id, site.customer.name, "customer")], kind: "investor", createdBy: "system" });
  if (added.length > 0) store.set({ ...state, conversations: [...state.conversations, ...added] });
}

/** A dealer has its conversation: the owners, the site leads and the dealer's contact. */
export function ensureMerchantChat(merchant: { id: string; name: string; contact: string }) {
  const state = store.get();
  if (state.conversations.some((c) => c.scope === merchant.id && c.kind === "merchant")) return;
  store.set({
    ...state,
    conversations: [...state.conversations, { id: `c-${merchant.id}`, title: `Trgovec: ${merchant.name}`, scope: merchant.id, groupIds: [OWNERS_GROUP, LEADS_GROUP], members: [person(merchant.id, `${merchant.contact}, ${merchant.name}`, "merchant")], kind: "merchant", createdBy: "system" }],
  });
}
