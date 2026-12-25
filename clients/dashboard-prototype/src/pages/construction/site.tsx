import { useEffect } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ChevronRight, Pencil, Plus } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { Panel, ShareBar, StatTile } from "@/components/charts";
import { ChatTabs } from "@/components/chat-tabs";
import { BackLink, Fact } from "@/components/form-kit";
import { ChoiceBar } from "@/components/list-kit";
import { Sign, type SignKind } from "@/components/sign";
import { useCanOpen } from "@/hooks/use-can-open";
import { useFormat } from "@/hooks/use-format";
import { useAssets } from "@/mocks/assets";
import { ensureSiteChats, type Participant } from "@/mocks/chat";
import { siteMoney } from "@/lib/site-money";
import { SITE_STATUSES, setSiteStatus, useConstruction, type SiteStatus } from "@/mocks/construction";
import { extrasOfSite, useExtras } from "@/mocks/extras";
import { filesAt, useFiles } from "@/mocks/files";
import { useLeave } from "@/mocks/leave";
import { hoursOfSite, useHrm } from "@/mocks/hrm";
import { ordersOfSite, useOrders } from "@/mocks/orders";
import { useSchedule } from "@/mocks/schedule";
import { isLate, useTasks } from "@/mocks/tasks";
import { KM_RATE, tripsOfSite, useTrips } from "@/mocks/trips";
import { daysBetween, today } from "@/mocks/util";
import { currentAccount } from "@/prototype/access";
import { NotFoundPage } from "@/pages/not-found";

/**
 * One subject of the site: its name, how much there is and what is newest, and a button that adds to it. The row leads
 * to that subject's own list, already limited to this site. A subject the person may not open is not on the page at all.
 */
function Subject({ to, title, count, latest, sign, add }: { to: string; title: string; count?: string; latest?: string; sign?: SignKind; add?: { to: string; label: string } }) {
  const can = useCanOpen();
  if (!can(to)) return null;
  return (
    <li className="flex items-center gap-2">
      <Link to={to} className="group flex min-h-16 min-w-0 flex-1 items-center gap-3 py-[var(--list-row-py)] focus-visible:-outline-offset-2">
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
            <span className="text-[length:var(--type-row)] font-bold">{title}</span>
            {count && (
              <span className="inline-flex items-center gap-2 text-base">
                {sign && <Sign kind={sign} />}
                {count}
              </span>
            )}
          </span>
          {latest && <span className="line-clamp-1 text-sm text-muted-foreground">{latest}</span>}
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
      </Link>
      {add && can(add.to) && (
        <Button asChild variant="outline" size="icon">
          <Link to={add.to} aria-label={`${title}: ${add.label}`} title={add.label}>
            <Plus aria-hidden="true" />
          </Link>
        </Button>
      )}
    </li>
  );
}

// One construction site, as the crossroads of everything about it: its stage and dates, one row for each subject (diary,
// tasks, defects, orders …) that leads on, then its money and people. The rows show the count and the newest, not the
// lists themselves. It composes: each figure comes from its own module's data, found by the site's id.
export function SitePage() {
  const { t } = useTranslation("construction");
  const { date, number, moneyOf, canSee } = useFormat();
  const money = moneyOf("construction.sites.finance");
  const { siteId } = useParams();
  const [params] = useSearchParams();
  const construction = useConstruction();
  const { sites, diary, deliveries, defects } = construction;
  const hrm = useHrm();
  const { steps } = useSchedule();
  const { assets } = useAssets();
  const orders = useOrders();
  const trips = useTrips();
  const taskState = useTasks();
  const fileState = useFiles();
  const extras = useExtras();
  const leave = useLeave();
  const site = sites.find((s) => s.id === siteId);
  // Every site starts with its two conversations: the crew, and the owners with the investor.
  useEffect(() => {
    if (site) ensureSiteChats({ scope: site.projectId ?? site.id, name: site.name, customer: site.customer ? { id: site.customer.id, name: site.customer.name } : null });
  }, [site]);
  if (!site) return <NotFoundPage />;

  const here = `/construction/sites/${site.id}`;
  const only = `?site=${site.id}`;
  const entries = diary.filter((d) => d.siteId === site.id).sort((a, b) => b.date.localeCompare(a.date));
  const notes = deliveries.filter((d) => d.siteId === site.id);
  const openDefects = defects.filter((d) => d.siteId === site.id && d.status !== "confirmed");
  const worst = openDefects.find((d) => d.severity === "critical");
  const siteSteps = steps.filter((s) => s.site.id === site.id).sort((a, b) => a.startOn.localeCompare(b.startOn));
  const nextStep = siteSteps.find((s) => s.endOn >= today());
  const siteOrders = ordersOfSite(orders, site.id).sort((a, b) => b.createdOn.localeCompare(a.createdOn));
  const siteTrips = tripsOfSite(trips, site.id).sort((a, b) => b.date.localeCompare(a.date));
  const siteTasks = taskState.tasks.filter((x) => x.site?.id === site.id && x.status !== "done").sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const siteFiles = filesAt(fileState, "site", site.id);

  if (params.get("view") === "chat") {
    // The people a chat of this site may be opened with: whoever worked, is planned or drove for it, its investor and
    // the dealers it orders from.
    const tied = new Set<string>([
      ...entries.flatMap((d) => d.workers.map((w) => w.id)),
      ...siteSteps.flatMap((x) => x.workers.map((w) => w.id)),
      ...siteTrips.flatMap((x) => x.workers.map((w) => w.id)),
      ...(site.customer ? [site.customer.id] : []),
      ...siteOrders.flatMap((o) => (o.merchant ? [o.merchant.id] : [])),
      ...siteTrips.flatMap((x) => (x.stop ? [x.stop.merchantId] : [])),
    ]);
    return (
      <div className="max-w-4xl space-y-6">
        <div>
          <BackLink to={here}>{site.name}</BackLink>
          <h1 className="font-display text-3xl font-bold">{t("sites.block.chat")}</h1>
        </div>
        <ChatTabs scope={site.projectId ?? site.id} allow={(p: Participant) => tied.has(p.id)} />
      </div>
    );
  }

  const sum = siteMoney(site, { construction, extras, trips, hrm, leave });
  const siteExtras = extrasOfSite(extras, site.id).sort((a, b) => b.createdOn.localeCompare(a.createdOn));
  const waiting = siteExtras.filter((x) => x.status === "sent");
  const total = Math.max(1, daysBetween(site.startOn, site.endOn));
  const elapsed = Math.min(total, Math.max(0, daysBetween(site.startOn, today())));
  const percent = Math.round((elapsed / total) * 100);
  const hours = hoursOfSite(hrm, site.id).reduce((sum, h) => sum + h.hours, 0);
  const onSite = assets.filter((a) => a.site?.id === site.id);
  const crew = new Map(entries.slice(0, 7).flatMap((e) => e.workers).map((w) => [w.id, w]));

  return (
    <div className="max-w-4xl space-y-8">
      <div className="space-y-5">
        <div>
          <BackLink to="/construction/sites">{t("sites.back")}</BackLink>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <h1 className="font-display text-3xl font-bold">{site.name}</h1>
              <p className="text-base text-muted-foreground">{site.address}</p>
            </div>
            <Button asChild variant="outline">
              <Link to={`${here}/edit`}>
                <Pencil aria-hidden="true" />
                {t("sites.edit")}
              </Link>
            </Button>
          </div>
        </div>

        <ChoiceBar
          label={t("sites.status")}
          value={site.status}
          onChange={(id) => {
            const status = id as SiteStatus;
            setSiteStatus(site.id, status);
            toast(t("sites.statusChanged", { status: t(`siteStatus.${status}`) }));
          }}
          options={SITE_STATUSES.map((s) => ({ id: s, label: t(`siteStatus.${s}`) }))}
        />

        <div className="space-y-1.5">
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={t("sites.progress")} className="h-2 overflow-hidden rounded-full bg-surface-4">
            <div className="h-full bg-foreground" style={{ width: `${percent}%` }} />
          </div>
          <p className="text-sm text-muted-foreground">{t("sites.progressText", { percent, days: Math.max(0, total - elapsed) })}</p>
        </div>

        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Fact label={t("sites.form.startOn")}>{date(site.startOn)}</Fact>
          <Fact label={t("sites.form.endOn")}>{date(site.endOn)}</Fact>
          <Fact label={t("sites.form.customer")}>
            {site.customer ? (
              <Link plain to={`/crm/customers/${site.customer.id}`} className="text-link">
                {site.customer.name}
              </Link>
            ) : (
              "–"
            )}
          </Fact>
          {site.projectId && (
            <Fact label={t("sites.quote")}>
              <Link plain to={`/quotes/projects/${site.projectId}`} className="text-link">
                {t("sites.fromQuote")}
              </Link>
            </Fact>
          )}
        </dl>
      </div>

      <ul className="divide-y divide-border border-y border-border">
        <Subject
          to={`/construction/diary${only}`}
          title={t("sites.block.diary")}
          count={entries[0] ? date(entries[0].date) : t("sites.block.noEntries")}
          latest={entries[0]?.work}
          add={{ to: `/construction/diary/new${only}`, label: t("sites.block.addEntry") }}
        />
        <Subject
          to={`/construction/tasks${only}`}
          title={t("sites.block.tasks")}
          count={t("sites.block.taskCount", { count: siteTasks.length })}
          latest={siteTasks[0]?.title}
          sign={siteTasks.some(isLate) ? "watch" : undefined}
          add={{ to: `/construction/tasks/new${only}`, label: t("sites.block.addTask") }}
        />
        <Subject
          to={`/construction/defects${only}`}
          title={t("sites.block.defects")}
          count={t("sites.block.openDefects", { count: openDefects.length })}
          latest={(worst ?? openDefects[0])?.title}
          sign={worst ? "stop" : openDefects.length > 0 ? "watch" : "safe"}
          add={{ to: `/construction/defects/new${only}`, label: t("sites.block.report") }}
        />
        <Subject
          to={`/construction/extras${only}`}
          title={t("sites.block.extras")}
          count={waiting.length > 0 ? t("sites.block.extrasWaiting", { count: waiting.length }) : t("sites.block.extraCount", { count: siteExtras.length })}
          latest={(waiting[0] ?? siteExtras[0])?.title}
          sign={waiting.length > 0 ? "watch" : undefined}
          add={currentAccount().kind === "staff" ? { to: `/construction/extras/new${only}`, label: t("sites.block.addExtra") } : undefined}
        />
        <Subject
          to="/schedule/planner"
          title={t("sites.block.schedule")}
          count={nextStep ? `${date(nextStep.startOn)} – ${date(nextStep.endOn)}` : t("sites.block.noSteps")}
          latest={nextStep?.title}
          add={{ to: `/schedule/planner/new${only}`, label: t("sites.block.addStep") }}
        />
        <Subject
          to={`/construction/deliveries${only}`}
          title={t("sites.block.deliveries")}
          count={t("sites.block.deliveryCount", { count: notes.length })}
          add={{ to: `/construction/deliveries/new${only}`, label: t("sites.block.addDelivery") }}
        />
        <Subject
          to={`/construction/orders${only}`}
          title={t("sites.block.orders")}
          count={t("sites.block.orderCount", { count: siteOrders.filter((o) => o.status !== "done").length })}
          latest={siteOrders[0]?.title}
          add={{ to: `/construction/orders/new${only}`, label: t("sites.block.addOrder") }}
        />
        <Subject
          to={`/construction/trips${only}`}
          title={t("sites.block.trips")}
          count={t("sites.block.tripCount", { count: siteTrips.filter((x) => x.status === "planned").length })}
          latest={siteTrips[0]?.purpose}
          add={{ to: `/construction/trips/new${only}`, label: t("sites.block.addTrip") }}
        />
        <Subject to={`${here}/files`} title={t("sites.block.files")} count={t("sites.block.fileCount", { count: siteFiles.length })} />
        <Subject to={`${here}?view=chat`} title={t("sites.block.chat")} />
      </ul>

      {canSee("construction.sites.finance") && (
        <Panel
          id="b-money"
          title={t("sites.block.money")}
          action={
            <Link to={`/finance/cashflow?site=${site.projectId ?? site.id}`} className="text-link">
              {t("sites.block.moneyDetails")}
            </Link>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-6">
            <StatTile label={t("sites.money.expected")} value={money(sum.expected)} hint={sum.contract > 0 ? t("sites.money.expectedHint", { quote: money(sum.contract), extra: money(sum.extra) }) : t("sites.money.noQuote")} />
            <StatTile label={t("sites.money.income")} value={money(sum.received)} hint={t("sites.money.incomeHint", { open: money(sum.open) })} />
            <StatTile label={t("sites.money.expense")} value={money(sum.spent)} hint={t("sites.money.expenseHint", { unpaid: money(sum.unpaid) })} />
            <StatTile label={t("sites.money.result")} value={`${sum.margin > 0 ? "+" : ""}${money(sum.margin)}`} hint={sum.margin >= 0 ? t("sites.money.good") : t("sites.money.bad")} tone={sum.margin >= 0 ? "good" : "warn"} />
          </div>
          <h3 className="pt-2 text-base font-bold">{t("sites.money.breakdown")}</h3>
          <ShareBar label={t("sites.money.material")} value={sum.material} total={sum.spent} text={money(sum.material)} />
          <ShareBar label={t("sites.money.transport")} value={sum.transport} total={sum.spent} text={money(sum.transport)} />
          <ShareBar label={t("sites.money.labour")} value={sum.labour} total={sum.spent} text={money(sum.labour)} />
          <p className="text-sm text-muted-foreground">{t("sites.money.costsHint", { rate: moneyOf("construction.sites.finance")(KM_RATE) })}</p>
        </Panel>
      )}

      <Panel id="b-people" title={t("sites.block.people")}>
        {crew.size === 0 ? (
          <p className="text-base text-muted-foreground">{t("sites.block.noPeople")}</p>
        ) : (
          <ul className="flex flex-wrap gap-x-6">
            {[...crew.values()].map((w) => (
              <li key={w.id}>
                <Link plain to={`/hrm/${w.kind === "employee" ? "employees" : w.kind === "subcontractor" ? "subcontractors" : "students"}/${w.id}`} className="text-link">
                  {w.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="text-base">{t("sites.block.hours", { hours: number(hours) })}</p>
        {onSite.length > 0 && <p className="text-base text-muted-foreground">{t("sites.block.assets", { names: onSite.map((a) => a.name).join(", ") })}</p>}
      </Panel>
    </div>
  );
}
