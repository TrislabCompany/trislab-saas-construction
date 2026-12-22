import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Building2, HardHat, Landmark, MessageSquare, PencilRuler, UserRound } from "lucide-react";
import { cn } from "@trislabcompany/framework-ui";
import { ChatPanel } from "@/components/chat-panel";
import { EntityPageHeader } from "@/components/list";
import { useFormat } from "@/hooks/use-format";
import { channelKey, lastOf, useChat, type Author, type ChatKind } from "@/mocks/chat";
import { useConstruction } from "@/mocks/construction";
import { ME, useHrm } from "@/mocks/hrm";
import { today } from "@/mocks/util";

type Channel = { key: string; kind: ChatKind; title: string; subtitle: string; others: Author[] };
const ICON = { company: Building2, direct: UserRound, site: HardHat, investor: Landmark, architect: PencilRuler } as const;

// The conversations of the firm on one page, each on its own level: everyone (the director to all employees), one other
// employee, a site (the crew of the day, taken from the diary, so it is a different team on a different day), and the two
// outside sides of a project: the investor and the architect. On a phone the list and the conversation are two screens.
export function ChatPage() {
  const { t } = useTranslation("chat");
  const { date } = useFormat();
  const [params] = useSearchParams();
  const chat = useChat();
  const hrm = useHrm();
  const { sites, diary } = useConstruction();
  const me = hrm.workers.find((w) => w.id === ME);
  const meAuthor: Author = { id: ME, name: me?.name ?? "" };

  const channels: Channel[] = [{ key: channelKey("company"), kind: "company", title: t("company.title"), subtitle: t("company.subtitle", { count: hrm.workers.filter((w) => w.active && w.kind === "employee").length }), others: [{ id: "owner", name: t("company.director") }] }];
  for (const w of hrm.workers.filter((x) => x.active && x.kind === "employee" && x.id !== ME)) {
    channels.push({ key: channelKey("direct", w.id), kind: "direct", title: w.name, subtitle: w.role, others: [{ id: w.id, name: w.name }] });
  }
  for (const site of sites.filter((s) => s.status !== "closed")) {
    const entries = diary.filter((d) => d.siteId === site.id).sort((a, b) => b.date.localeCompare(a.date));
    const entry = entries.find((d) => d.date === today()) ?? entries[0];
    const crew = entry ? entry.workers.map((w) => w.name).join(", ") : "";
    channels.push({
      key: channelKey("site", site.id),
      kind: "site",
      title: site.name,
      subtitle: entry ? t("site.crew", { date: date(entry.date), names: crew }) : t("site.noCrew"),
      others: entry ? entry.workers.filter((w) => w.id !== ME).map((w) => ({ id: w.id, name: w.name })) : [],
    });
    if (site.customer) channels.push({ key: channelKey("investor", site.id), kind: "investor", title: t("investor.title", { site: site.name }), subtitle: site.customer.name, others: [{ id: site.customer.id, name: site.customer.name }] });
    channels.push({ key: channelKey("architect", site.id), kind: "architect", title: t("architect.title", { site: site.name }), subtitle: t("architect.subtitle"), others: [{ id: "x-architect", name: t("architect.name") }] });
  }

  const open = channels.find((c) => c.key === params.get("channel"));

  const list = (
    <nav aria-label={t("list")} className={cn("space-y-1", open && "hidden lg:block")}>
      <ul className="zebra divide-y divide-border rounded-md border border-border bg-card">
        {channels.map((c) => {
          const Icon = ICON[c.kind];
          const last = lastOf(chat, c.key);
          return (
            <li key={c.key}>
              <Link
                to={`/hrm/chat?channel=${encodeURIComponent(c.key)}`}
                aria-current={open?.key === c.key ? "true" : undefined}
                className={cn("flex min-h-[var(--control-h)] items-center gap-3 px-3 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring hover:bg-surface-4/60", open?.key === c.key && "bg-primary-soft")}
              >
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-medium">{c.title}</span>
                  <span className="block truncate text-sm text-muted-foreground">{last ? `${last.author.name}: ${last.text}` : c.subtitle}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={MessageSquare} title={t("title")} description={t("description")} />
      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        {list}
        <div className={cn("space-y-3", !open && "hidden lg:block")}>
          {open ? (
            <>
              <Link to="/hrm/chat" className="inline-flex min-h-[var(--control-h)] items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground lg:hidden">
                <ArrowLeft className="size-5" aria-hidden="true" />
                {t("back")}
              </Link>
              <div>
                <h2 className="font-display text-2xl font-semibold">{open.title}</h2>
                <p className="text-sm text-muted-foreground">{open.subtitle}</p>
              </div>
              <ChatPanel channel={open.key} me={meAuthor} others={open.kind === "direct" || open.kind === "company" || open.kind === "site" || open.kind === "investor" || open.kind === "architect" ? open.others : []} title={open.title} />
            </>
          ) : (
            <p className="rounded-md border border-dashed border-border-strong p-6 text-base text-muted-foreground">{t("pick")}</p>
          )}
        </div>
      </div>
    </div>
  );
}
