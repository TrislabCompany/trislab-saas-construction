// Module Chat: messages between people, on the level they belong to. A channel is a kind and the id of what it is about:
// the whole firm (the director to everyone), two employees (direct), a site (the crew of the day: who is in it comes from
// the site diary, so it changes every day), the investor and the builder of a project, the architect and the builder of a
// project. The module keeps the id and the name of each author and nothing else of the people; who may read a channel is
// decided where the channel is shown. The framework has no chat module yet, so this is the candidate to build there.
import { CUSTOMER, WORKER } from "@/mocks/scenario";
import { createStore, newId } from "@/mocks/util";

export type ChatKind = "company" | "direct" | "site" | "investor" | "architect";
export type Author = { id: string; name: string };
export type Message = { id: string; channel: string; author: Author; at: string; text: string };

export const channelKey = (kind: ChatKind, ref = "") => `${kind}:${ref}`;

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const director: Author = { id: "owner", name: "Direktor" };
const { luka, maja, dejan } = WORKER;
const investor: Author = { id: CUSTOMER.mlinska.id, name: CUSTOMER.mlinska.name };
const architect: Author = { id: "x-zala", name: "Zala Kocjan, arhitektka" };

const msg = (channel: string, author: Author, ago: number, text: string): Message => ({ id: newId("m"), channel, author, at: minutesAgo(ago), text });

const messages: Message[] = [
  msg("company:", director, 2900, "Nova varnostna navodila veljajo na vseh gradbiščih. Preberite jih med datotekami."),
  msg("company:", maja, 2870, "Prebrano. Čelade za študente so v kombiju."),
  msg("company:", director, 400, "Oder na Mlinski bo pregledan v četrtek. Do takrat nihče ne dela na njem."),
  msg("direct:w-maja", maja, 190, "Ali lahko jutri odneseš vrtalno kladivo na Mlinsko?"),
  msg("direct:w-maja", luka, 170, "Ja, že je v kombiju."),
  msg("site:mlinska-fasada", luka, 600, "Začnemo ob sedmih. Lepilo pride ob devetih."),
  msg("site:mlinska-fasada", dejan, 580, "Oder je na južni strani pripravljen."),
  msg("site:mlinska-fasada", maja, 300, "Fotografija drugega nadstropja je v dnevniku."),
  msg("investor:mlinska-fasada", investor, 1500, "Kdaj bomo lahko videli dokončano južno steno?"),
  msg("investor:mlinska-fasada", luka, 1450, "Južna stena bo gotova do konca prihodnjega tedna. Poslali vam bomo fotografije."),
  msg("architect:mlinska-fasada", architect, 2000, "V načrtu sem spremenila barvo sokla, revizija C. Uporabite to."),
  msg("architect:mlinska-fasada", luka, 1900, "Razumem, barvo naročimo še danes."),
];

const store = createStore({ messages });
export const useChat = store.use;

export const messagesOf = (state: { messages: Message[] }, channel: string) => state.messages.filter((m) => m.channel === channel).sort((a, b) => a.at.localeCompare(b.at));
export const lastOf = (state: { messages: Message[] }, channel: string) => messagesOf(state, channel).at(-1);

export function send(channel: string, author: Author, text: string) {
  const trimmed = text.trim();
  if (trimmed === "") return;
  store.set({ messages: [...store.get().messages, { id: newId("m"), channel, author, at: new Date().toISOString(), text: trimmed }] });
}
