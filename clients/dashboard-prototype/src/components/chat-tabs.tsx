import { useId, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Plus, Search, UserPlus, X } from "lucide-react";
import { Badge, Button, Input, cn } from "@trislabcompany/framework-ui";
import { ChatPanel } from "@/components/chat-panel";
import { ENGINEERS } from "@/mocks/engineers";
import { closeConversation, createConversation, updateConversation, useChat, type Conversation, type Participant, type ParticipantKind } from "@/mocks/chat";
import { listCustomerRefs, useCrm } from "@/mocks/crm";
import { ME, useHrm } from "@/mocks/hrm";
import { useMerchants } from "@/mocks/merchants";
import { isIn } from "@/lib/chat-access";
import { currentAccount, fullName, groupById } from "@/prototype/access";

// Chat in tabs: each conversation has a tab of its own, and the "+" tab opens a new one, in which the person puts whom
// they like: employees, subcontractors, students, the investor, an architect or an engineer, a dealer's contact. The
// default conversations (the crew, the owners and the investor) are made for every site by `ensureSiteChats`. A person
// reads the conversations of the groups they are in and the ones they were added to by name, and no other.

/** The people a conversation can be given, from the modules that know them (a page composes the modules; each keeps its own data). */
function useDirectory(): Participant[] {
  const { workers } = useHrm();
  useCrm();
  const merchants = useMerchants().merchants;
  return useMemo(
    () => [
      ...workers.filter((w) => w.active).map((w): Participant => ({ id: w.id, name: w.name, kind: w.kind })),
      ...listCustomerRefs().map((c): Participant => ({ id: c.id, name: c.name, kind: "customer" })),
      ...ENGINEERS.filter((x) => x.active && (x.field === "A" || x.field === "G")).map((x): Participant => ({ id: x.id, name: x.name, kind: x.field === "A" ? "architect" : "engineer" })),
      ...merchants.map((m): Participant => ({ id: m.id, name: `${m.contact}, ${m.name}`, kind: "merchant" })),
    ],
    [workers, merchants],
  );
}

const KINDS: ParticipantKind[] = ["employee", "subcontractor", "student", "customer", "architect", "engineer", "merchant"];

/** The picker of people: a search box and the people of each kind as chips to switch on and off. */
function PeoplePicker({ value, onChange, label, allow }: { value: Participant[]; onChange: (people: Participant[]) => void; label: string; allow?: (p: Participant) => boolean }) {
  const { t } = useTranslation("chat");
  const everyone = useDirectory();
  // A chat of a site is open only to the people tied to that site (and to the ones already in it).
  const directory = allow ? everyone.filter((p) => allow(p) || value.some((v) => v.id === p.id)) : everyone;
  const [query, setQuery] = useState("");
  const id = useId();
  const needle = query.trim().toLowerCase();
  const has = (p: Participant) => value.some((v) => v.id === p.id);
  const toggle = (p: Participant) => onChange(has(p) ? value.filter((v) => v.id !== p.id) : [...value, p]);
  return (
    <div role="group" aria-labelledby={id} className="space-y-3">
      <p id={id} className="text-sm font-medium">
        {label}
      </p>
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t("people.search")} placeholder={t("people.search")} className="h-[var(--control-h)] pl-10 text-base" />
      </div>
      {KINDS.map((kind) => {
        const list = directory.filter((p) => p.kind === kind && (needle === "" || p.name.toLowerCase().includes(needle) || has(p)));
        if (list.length === 0) return null;
        return (
          <div key={kind} className="space-y-1.5">
            <p className="text-sm text-muted-foreground">{t(`kind.${kind}`)}</p>
            <div className="flex flex-wrap gap-2">
              {list.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={has(p)}
                  onClick={() => toggle(p)}
                  className={cn(
                    "min-h-[var(--control-h)] rounded-md border px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    has(p) ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card text-foreground hover:bg-accent",
                  )}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * The conversations of a page as tabs. `scope` limits them to one site, project or dealer (a new tab opened there
 * belongs to it); without it the tabs are all the conversations the person is in.
 */
export function ChatTabs({ scope = null, all = false, allow }: { scope?: string | null; all?: boolean; allow?: (p: Participant) => boolean }) {
  const { t } = useTranslation("chat");
  const chat = useChat();
  const [params, setParams] = useSearchParams();
  const me = { id: ME, name: fullName(currentAccount()) };
  const mine = chat.conversations.filter((c) => (all || c.scope === scope) && isIn(c));
  const wanted = params.get("chat");
  const active = wanted === "new" ? null : (mine.find((c) => c.id === wanted) ?? mine[0] ?? null);
  const creating = wanted === "new" || (mine.length === 0 && active === null);
  const select = (id: string) => setParams((p) => { const next = new URLSearchParams(p); next.set("chat", id); return next; }, { replace: true });

  return (
    <div data-chat className="space-y-3">
      <div role="tablist" aria-label={t("tabs")} className="-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4 lg:mx-0 lg:px-0">
        {mine.map((c) => {
          const selected = !creating && active?.id === c.id;
          return (
            <button
              key={c.id}
              id={`chat-tab-${c.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="chat-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => select(c.id)}
              className={cn(
                "min-h-[var(--control-h)] shrink-0 border-b-2 px-4 text-base font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                selected ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {c.title}
            </button>
          );
        })}
        <button
          type="button"
          role="tab"
          aria-selected={creating}
          aria-controls="chat-panel"
          tabIndex={creating ? 0 : -1}
          onClick={() => select("new")}
          className={cn(
            "inline-flex min-h-[var(--control-h)] shrink-0 items-center gap-1.5 border-b-2 px-4 text-base font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
            creating ? "border-primary text-foreground" : "border-transparent text-primary-text hover:text-foreground",
          )}
        >
          <Plus className="size-5" aria-hidden="true" />
          {t("new")}
        </button>
      </div>
      <div id="chat-panel" role="tabpanel" aria-labelledby={creating ? undefined : active ? `chat-tab-${active.id}` : undefined} aria-label={creating ? t("new") : undefined}>
        {creating ? <NewChat scope={scope} allow={allow} onCreated={select} first={mine.length === 0} /> : active ? <OneChat key={active.id} conversation={active} me={me} allow={allow} onClosed={() => setParams((p) => { const next = new URLSearchParams(p); next.delete("chat"); return next; }, { replace: true })} /> : null}
      </div>
    </div>
  );
}

function NewChat({ scope, allow, onCreated, first }: { scope: string | null; allow?: (p: Participant) => boolean; onCreated: (id: string) => void; first: boolean }) {
  const { t } = useTranslation("chat");
  const [title, setTitle] = useState("");
  const [people, setPeople] = useState<Participant[]>([]);
  const [tried, setTried] = useState(false);
  const missing = people.length === 0;
  return (
    <form
      noValidate
      className="space-y-4 rounded-md border border-border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (missing) return;
        const name = title.trim() || people.map((p) => p.name.split(",")[0]).slice(0, 3).join(", ");
        const id = createConversation({ title: name, scope, members: people, createdBy: currentAccount().id });
        toast.success(t("created", { name }));
        onCreated(id);
      }}
    >
      <div>
        <h3 className="font-display text-xl font-semibold">{t("new.title")}</h3>
        <p className="text-sm text-muted-foreground">{first ? t("new.firstHint") : t("new.hint")}</p>
      </div>
      <label className="block space-y-1 text-sm font-medium">
        {t("new.name")}
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("new.namePlaceholder")} className="h-[var(--control-h)] max-w-md text-base" />
      </label>
      <PeoplePicker value={people} onChange={setPeople} label={t("new.people")} allow={allow} />
      {tried && missing && <p className="text-sm font-medium text-destructive">{t("new.peopleRequired")}</p>}
      <Button type="submit" className="min-h-[var(--control-h)]">
        {t("new.create")}
      </Button>
    </form>
  );
}

function OneChat({ conversation, me, allow, onClosed }: { conversation: Conversation; me: { id: string; name: string }; allow?: (p: Participant) => boolean; onClosed: () => void }) {
  const { t } = useTranslation("chat");
  const [editing, setEditing] = useState(false);
  const groupNames = conversation.groupIds.map((g) => groupById(g)?.name).filter((n): n is string => Boolean(n));
  const others = conversation.members.filter((m) => m.id !== me.id);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <h3 className="font-display text-2xl font-semibold">{conversation.title}</h3>
          <ul className="flex flex-wrap gap-1.5" aria-label={t("members")}>
            {groupNames.map((n) => (
              <li key={n}>
                <Badge variant="info">{t("group", { name: n })}</Badge>
              </li>
            ))}
            {conversation.members.map((m) => (
              <li key={m.id}>
                <Badge variant="outline" className="gap-1">
                  {m.name}
                  <span className="text-muted-foreground">· {t(`kind.${m.kind}`)}</span>
                </Badge>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" className="min-h-[var(--control-h)]" aria-expanded={editing} onClick={() => setEditing(!editing)}>
            <UserPlus aria-hidden="true" />
            {t("addPeople")}
          </Button>
          {conversation.kind === "custom" && (
            <Button
              type="button"
              variant="outline"
              className="min-h-[var(--control-h)]"
              onClick={() => {
                closeConversation(conversation.id);
                toast(t("closed", { name: conversation.title }));
                onClosed();
              }}
            >
              <X aria-hidden="true" />
              {t("close")}
            </Button>
          )}
        </div>
      </div>
      {editing && (
        <div className="space-y-3 rounded-md border border-border bg-surface-4/40 p-4">
          <PeoplePicker value={conversation.members} onChange={(members) => updateConversation(conversation.id, { members })} label={t("new.people")} allow={allow} />
          <Button type="button" className="min-h-[var(--control-h)]" onClick={() => setEditing(false)}>
            {t("done")}
          </Button>
        </div>
      )}
      <ChatPanel channel={conversation.id} me={me} others={others} title={conversation.title} />
    </div>
  );
}
