import { useId, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Plus, Search, UserPlus, X } from "lucide-react";
import { Button, Input, cn } from "@trislabcompany/framework-ui";
import { ChatPanel } from "@/components/chat-panel";
import { Chip, FieldError } from "@/components/form-kit";
import { ENGINEERS } from "@/mocks/engineers";
import { closeConversation, createConversation, updateConversation, useChat, type Conversation, type Participant, type ParticipantKind } from "@/mocks/chat";
import { listCustomerRefs, useCrm } from "@/mocks/crm";
import { useHrm } from "@/mocks/hrm";
import { useMerchants } from "@/mocks/merchants";
import { useConstruction } from "@/mocks/construction";
import { useDb } from "@/mocks/store";
import { isIn } from "@/lib/chat-access";
import { accounts, currentAccount, fullName, groupById } from "@/prototype/access";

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

const FROM_OUTSIDE: ParticipantKind[] = ["customer", "architect", "engineer"];

/**
 * The people from outside the firm a conversation may have: the investor of its site or project, and the partners the
 * owner gave that site to. A conversation of the firm, or of a dealer, has none of them.
 */
function useOutsiders(scope: string | null): Set<string> {
  const { sites } = useConstruction();
  const { projects } = useDb();
  const site = scope ? sites.find((s) => (s.projectId ?? s.id) === scope) : undefined;
  const investor = site?.customer?.id ?? projects.find((p) => p.id === scope)?.customerId;
  const partners = site ? accounts().filter((a) => a.isActive && a.kind !== "staff" && a.siteIds.includes(site.id)) : [];
  return new Set([investor, ...partners.map((a) => a.partyId)].filter((id): id is string => Boolean(id)));
}

/** The picker of people: a search box and the people of each kind as chips to switch on and off. */
function PeoplePicker({ scope, value, onChange, label, allow }: { scope: string | null; value: Participant[]; onChange: (people: Participant[]) => void; label: string; allow?: (p: Participant) => boolean }) {
  const { t } = useTranslation("chat");
  const everyone = useDirectory();
  const outsiders = useOutsiders(scope);
  // Someone from outside only where the conversation is about their site; the firm's own people as the page says. Who is
  // already in stays listed, so they can be taken out.
  const directory = everyone.filter((p) => value.some((v) => v.id === p.id) || (FROM_OUTSIDE.includes(p.kind) ? outsiders.has(p.id) : (allow?.(p) ?? true)));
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
                <Chip key={p.id} chosen={has(p)} onClick={() => toggle(p)}>
                  {p.name}
                </Chip>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const TAB = "inline-flex min-h-[var(--control-h)] max-w-full items-center rounded-[var(--radius)] border px-4 text-base font-semibold [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * The conversations of a page as tabs. `scope` limits them to one site, project or dealer (a new tab opened there
 * belongs to it); without it the tabs are all the conversations the person is in.
 */
export function ChatTabs({ scope = null, all = false, allow }: { scope?: string | null; all?: boolean; allow?: (p: Participant) => boolean }) {
  const { t } = useTranslation("chat");
  const chat = useChat();
  const [params, setParams] = useSearchParams();
  // The signed-in person, by the id the rest of the app knows them by: every message is theirs alone.
  const account = currentAccount();
  const me = { id: account.workerId ?? account.partyId ?? account.id, name: fullName(account) };
  const mine = chat.conversations.filter((c) => (all || c.scope === scope) && isIn(c));
  const wanted = params.get("chat");
  const active = wanted === "new" ? null : (mine.find((c) => c.id === wanted) ?? mine[0] ?? null);
  const creating = wanted === "new" || (mine.length === 0 && active === null);
  const select = (id: string) => setParams((p) => { const next = new URLSearchParams(p); next.set("chat", id); return next; }, { replace: true });

  return (
    <div data-chat className="space-y-3">
      {/* The tabs wrap: a row that scrolls sideways hides conversations on a phone. */}
      <div role="tablist" aria-label={t("tabs")} className="flex flex-wrap gap-2">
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
              className={cn(TAB, selected ? "border-foreground bg-foreground text-background" : "border-input hover:bg-accent")}
            >
              {/* Inside one site the default tabs need no site name: "Crew", "Investor". */}
              {!all && (c.kind === "crew" || c.kind === "investor") ? c.title.split(":")[0] : c.title}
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
          className={cn(TAB, "gap-1.5", creating ? "border-foreground bg-foreground text-background" : "border-dashed border-input text-primary-text hover:bg-accent")}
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
      className="space-y-5"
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
      <PeoplePicker scope={scope} value={people} onChange={setPeople} label={t("new.people")} allow={allow} />
      {tried && missing && <FieldError>{t("new.peopleRequired")}</FieldError>}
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
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-[1_1_12rem]">
          {/* The chosen tab already shows the name; the heading is for a screen reader. */}
          <h3 className="sr-only">{conversation.title}</h3>
          {/* People are not a state: words, with no sign. */}
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label={t("members")}>
            {groupNames.map((n) => (
              <li key={n} className="font-semibold">
                {t("group", { name: n })}
              </li>
            ))}
            {conversation.members.map((m) => (
              <li key={m.id}>
                {m.name} <span className="text-muted-foreground">({t(`kind.${m.kind}`)})</span>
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
        <div className="space-y-3 border-y border-border py-4">
          <PeoplePicker scope={conversation.scope} value={conversation.members} onChange={(members) => updateConversation(conversation.id, { members })} label={t("new.people")} allow={allow} />
          <Button type="button" className="min-h-[var(--control-h)]" onClick={() => setEditing(false)}>
            {t("done")}
          </Button>
        </div>
      )}
      <ChatPanel channel={conversation.id} me={me} title={conversation.title} />
    </div>
  );
}
