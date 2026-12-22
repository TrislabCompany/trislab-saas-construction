import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { Fact } from "@/components/form-kit";
import { SiteStatusBadge } from "@/components/site-status-badge";
import { useFormat } from "@/hooks/use-format";
import { useAssets } from "@/mocks/assets";
import { StatTile } from "@/components/charts";
import { ChatPanel } from "@/components/chat-panel";
import { FilesPanel } from "@/components/files-panel";
import { channelKey, type Author } from "@/mocks/chat";
import { SITE_STATUSES, setSiteStatus, siteBalance, useConstruction } from "@/mocks/construction";
import { ME, hoursOfSite, useHrm } from "@/mocks/hrm";
import { useSchedule } from "@/mocks/schedule";
import { daysBetween, today } from "@/mocks/util";
import { TasksPanel } from "@/components/tasks-panel";
import { NotFoundPage } from "@/pages/not-found";

function Block({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-2 rounded-md border border-border p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="font-display text-xl font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const linkClass = "inline-flex min-h-[var(--control-h)] items-center gap-1.5 text-base font-medium text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

// The overview of one construction site: when the work begins and ends, the stage it is in, and what the other pages
// say about it. The page composes: each block reads its own module (the diary and the defects are this module's; the
// people on site and the hours are HRM's; the steps are Schedule's; the tools are Assets'), found by the site's id.
export function SitePage() {
  const { t } = useTranslation("construction");
  const { date, number, money } = useFormat();
  const { siteId } = useParams();
  const construction = useConstruction();
  const { sites, diary, deliveries, defects } = construction;
  const hrm = useHrm();
  const { steps } = useSchedule();
  const { assets } = useAssets();
  const site = sites.find((s) => s.id === siteId);
  if (!site) return <NotFoundPage />;

  const me = hrm.workers.find((w) => w.id === ME);
  const meAuthor: Author = { id: ME, name: me?.name ?? "" };
  const balance = siteBalance(construction, site);
  const total = Math.max(1, daysBetween(site.startOn, site.endOn));
  const elapsed = Math.min(total, Math.max(0, daysBetween(site.startOn, today())));
  const percent = Math.round((elapsed / total) * 100);
  const entries = diary.filter((d) => d.siteId === site.id).sort((a, b) => b.date.localeCompare(a.date));
  const notes = deliveries.filter((d) => d.siteId === site.id);
  const siteDefects = defects.filter((d) => d.siteId === site.id);
  const openDefects = siteDefects.filter((d) => d.status !== "confirmed");
  const siteSteps = steps.filter((s) => s.site.id === site.id).sort((a, b) => a.startOn.localeCompare(b.startOn));
  const hours = hoursOfSite(hrm, site.id).reduce((sum, h) => sum + h.hours, 0);
  const onSite = assets.filter((a) => a.site?.id === site.id);
  const crew = new Map(entries.slice(0, 7).flatMap((e) => e.workers).map((w) => [w.id, w]));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="space-y-3">
        <Link to="/construction/sites" className={linkClass}>
          <ArrowLeft className="size-5" aria-hidden="true" />
          {t("sites.back")}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold leading-tight">{site.name}</h1>
            <p className="text-base text-muted-foreground">{site.address}</p>
          </div>
          <Button asChild variant="outline" className="min-h-[var(--control-h)]">
            <Link to={`/construction/sites/${site.id}/edit`}>
              <Pencil aria-hidden="true" />
              {t("sites.edit")}
            </Link>
          </Button>
        </div>
      </div>

      <div role="group" aria-label={t("sites.status")} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SITE_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={site.status === s}
            onClick={() => {
              setSiteStatus(site.id, s);
              toast(t("sites.statusChanged", { status: t(`siteStatus.${s}`) }));
            }}
            className={cn(
              "min-h-[var(--control-h)] rounded-md border px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              site.status === s ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card hover:bg-accent",
            )}
          >
            {t(`siteStatus.${s}`)}
          </button>
        ))}
      </div>

      <dl className="grid gap-4 sm:grid-cols-4">
        <Fact label={t("sites.status")}>
          <SiteStatusBadge status={site.status} />
        </Fact>
        <Fact label={t("sites.form.startOn")}>{date(site.startOn)}</Fact>
        <Fact label={t("sites.form.endOn")}>{date(site.endOn)}</Fact>
        <Fact label={t("sites.form.customer")}>
          {site.customer ? (
            <Link to={`/crm/customers/${site.customer.id}`} className="text-primary-text hover:underline">
              {site.customer.name}
            </Link>
          ) : (
            "–"
          )}
        </Fact>
      </dl>
      <div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t("sites.progress")} className="h-3 overflow-hidden rounded-full bg-surface-4">
          <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{t("sites.progressText", { percent, days: Math.max(0, total - elapsed) })}</p>
      </div>
      {site.projectId && (
        <p className="text-base">
          <Link to={`/quotes/projects/${site.projectId}`} className="font-medium text-primary-text hover:underline">
            {t("sites.fromQuote")}
          </Link>
        </p>
      )}

      <section aria-labelledby="b-money" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="b-money" className="font-display text-xl font-semibold">
            {t("sites.block.money")}
          </h2>
          <Link to={`/finance/cashflow?site=${site.projectId ?? site.id}`} className={linkClass}>
            {t("sites.block.moneyDetails")}
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatTile label={t("sites.money.income")} value={money(balance.incomeTotal)} hint={t("sites.money.incomeHint")} tone="good" />
          <StatTile label={t("sites.money.expense")} value={money(balance.expenseTotal)} hint={t("sites.money.expenseHint")} tone="bad" />
          <StatTile label={t("sites.money.result")} value={`${balance.result > 0 ? "+" : ""}${money(balance.result)}`} hint={balance.result >= 0 ? t("sites.money.good") : t("sites.money.bad")} tone={balance.result >= 0 ? "good" : "warn"} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Block
          id="b-diary"
          title={t("sites.block.diary")}
          action={
            <Button asChild size="sm" variant="outline" className="min-h-[var(--control-h)]">
              <Link to={`/construction/diary/new?site=${site.id}`}>
                <Plus aria-hidden="true" />
                {t("sites.block.addEntry")}
              </Link>
            </Button>
          }
        >
          {entries.length === 0 ? (
            <p className="text-muted-foreground">{t("sites.block.noEntries")}</p>
          ) : (
            <ul className="space-y-1">
              {entries.slice(0, 3).map((e) => (
                <li key={e.id} className="text-base">
                  <span className="font-medium">{date(e.date)}</span>: {e.work}
                </li>
              ))}
            </ul>
          )}
          <Link to={`/construction/diary?site=${site.id}`} className={linkClass}>
            {t("sites.block.allEntries")}
          </Link>
          <Link to={`/construction/sites/${site.id}/intro`} className={linkClass}>
            {t("intro.open")}
          </Link>
        </Block>

        <Block
          id="b-defects"
          title={t("sites.block.defects")}
          action={
            <Button asChild size="sm" variant="outline" className="min-h-[var(--control-h)]">
              <Link to={`/construction/defects/new?site=${site.id}`}>
                <Plus aria-hidden="true" />
                {t("sites.block.report")}
              </Link>
            </Button>
          }
        >
          <p className="text-base">{t("sites.block.openDefects", { count: openDefects.length })}</p>
          <ul className="space-y-1">
            {openDefects.slice(0, 3).map((d) => (
              <li key={d.id}>
                <Link to={`/construction/defects/${d.id}`} className="text-base text-primary-text hover:underline">
                  {d.title}
                </Link>
              </li>
            ))}
          </ul>
          <Link to={`/construction/defects?site=${site.id}`} className={linkClass}>
            {t("sites.block.allDefects")}
          </Link>
        </Block>

        <Block
          id="b-deliveries"
          title={t("sites.block.deliveries")}
          action={
            <Button asChild size="sm" variant="outline" className="min-h-[var(--control-h)]">
              <Link to={`/construction/deliveries/new?site=${site.id}`}>
                <Plus aria-hidden="true" />
                {t("sites.block.addDelivery")}
              </Link>
            </Button>
          }
        >
          <p className="text-base">{t("sites.block.deliveryCount", { count: notes.length })}</p>
          <Link to={`/construction/deliveries?site=${site.id}`} className={linkClass}>
            {t("sites.block.allDeliveries")}
          </Link>
        </Block>

        <Block id="b-people" title={t("sites.block.people")}>
          {crew.size === 0 ? (
            <p className="text-muted-foreground">{t("sites.block.noPeople")}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {[...crew.values()].map((w) => (
                <li key={w.id} className="rounded-md border border-border-strong px-3 py-1 text-base">
                  <Link to={`/hrm/${w.kind === "employee" ? "employees" : w.kind === "subcontractor" ? "subcontractors" : "students"}/${w.id}`} className="hover:underline">
                    {w.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="text-base">{t("sites.block.hours", { hours: number(hours) })}</p>
          {onSite.length > 0 && <p className="text-base text-muted-foreground">{t("sites.block.assets", { names: onSite.map((a) => a.name).join(", ") })}</p>}
        </Block>

        <Block id="b-schedule" title={t("sites.block.schedule")}>
          {siteSteps.length === 0 ? (
            <p className="text-muted-foreground">{t("sites.block.noSteps")}</p>
          ) : (
            <ul className="space-y-1">
              {siteSteps.slice(0, 4).map((s) => (
                <li key={s.id} className="text-base">
                  <Link to={`/schedule/planner/${s.id}`} className="text-primary-text hover:underline">
                    {s.title}
                  </Link>{" "}
                  <span className="text-sm text-muted-foreground">
                    {date(s.startOn)} – {date(s.endOn)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link to={`/schedule/planner/new?site=${site.id}`} className={linkClass}>
            {t("sites.block.addStep")}
          </Link>
        </Block>
      </div>

      <TasksPanel siteId={site.id} />

      <FilesPanel level="site" refId={site.id} refLabel={site.name} kinds={["plan", "photo", "other"]} who={me?.name ?? ""} />
      <FilesPanel level="project" refId={site.projectId ?? site.id} refLabel={site.name} kinds={["contract", "other", "photo"]} who={me?.name ?? ""} />

      <section aria-labelledby="b-chat" className="space-y-3">
        <h2 id="b-chat" className="font-display text-xl font-semibold">
          {t("sites.block.chat")}
        </h2>
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="space-y-1">
            <h3 className="text-base font-medium">{t("sites.chat.crew")}</h3>
            <ChatPanel channel={channelKey("site", site.id)} me={meAuthor} others={[]} title={t("sites.chat.crew")} />
          </div>
          {site.customer && (
            <div className="space-y-1">
              <h3 className="text-base font-medium">{t("sites.chat.investor", { name: site.customer.name })}</h3>
              <ChatPanel channel={channelKey("investor", site.id)} me={meAuthor} others={[{ id: site.customer.id, name: site.customer.name }]} title={t("sites.chat.investor", { name: site.customer.name })} />
            </div>
          )}
          <div className="space-y-1">
            <h3 className="text-base font-medium">{t("sites.chat.architect")}</h3>
            <ChatPanel channel={channelKey("architect", site.id)} me={meAuthor} others={[{ id: "x-architect", name: t("sites.chat.architectName") }]} title={t("sites.chat.architect")} />
          </div>
        </div>
      </section>
    </div>
  );
}
