// Module Chat: messages between people, on the level they belong to. A channel is a kind and the id of what it is about:
// the whole firm (the director to everyone), two employees (direct), a site (the crew of the day: who is in it comes from
// the site diary, so it changes every day), the investor and the builder of a project, the architect and the builder of a
// project. The module keeps the id and the name of each author and nothing else of the people; who may read a channel is
// decided where the channel is shown. The framework has no chat module yet, so this is the candidate to build there.
import { createStore, newId } from "@/mocks/util";

export type ChatKind = "company" | "direct" | "site" | "investor" | "architect";
export type Author = { id: string; name: string };
export type Message = { id: string; channel: string; author: Author; at: string; text: string };

export const channelKey = (kind: ChatKind, ref = "") => `${kind}:${ref}`;

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const director: Author = { id: "owner", name: "Director" };
const luka: Author = { id: "w-luka", name: "Luka Kranjc" };
const maja: Author = { id: "w-maja", name: "Maja Rupnik" };
const dejan: Author = { id: "w-dejan", name: "Dejan Blatnik" };
const investor: Author = { id: "c-mlinska", name: "Stanovanjska skupnost Mlinska 12" };
const architect: Author = { id: "x-zala", name: "Architect Zala" };

const msg = (channel: string, author: Author, ago: number, text: string): Message => ({ id: newId("m"), channel, author, at: minutesAgo(ago), text });

const messages: Message[] = [
  msg("company:", director, 2900, "On Monday the new safety instructions apply on every site. Please read them in Files."),
  msg("company:", maja, 2870, "Read. The helmets for the students are in the van."),
  msg("company:", director, 400, "The scaffolding on Mlinska is inspected on Thursday. Nobody works on it before."),
  msg("direct:w-maja", maja, 190, "Can you take the drill to Mlinska tomorrow?"),
  msg("direct:w-maja", luka, 170, "Yes, it is in the van already."),
  msg("site:mlinska-fasada", luka, 600, "Start at seven. Adhesive arrives at nine."),
  msg("site:mlinska-fasada", dejan, 580, "Scaffolding is ready on the south side."),
  msg("site:mlinska-fasada", maja, 300, "Photo of the second floor is in the diary."),
  msg("investor:mlinska-fasada", investor, 1500, "When can we see the south wall finished?"),
  msg("investor:mlinska-fasada", luka, 1450, "The south wall will be done by the end of next week. We will send photos."),
  msg("architect:mlinska-fasada", architect, 2000, "I changed the colour of the plinth in the plan, revision C. Please use that one."),
  msg("architect:mlinska-fasada", luka, 1900, "Understood, we will order the colour today."),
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
