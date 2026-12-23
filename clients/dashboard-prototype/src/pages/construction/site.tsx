import { useEffect, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import { Button, cn } from "@trislabcompany/framework-ui";
import { Fact } from "@/components/form-kit";
import { SiteStatusBadge } from "@/components/site-status-badge";
import { useFormat } from "@/hooks/use-format";
import { useCanOpen } from "@/hooks/use-can-open";
import { PagedList } from "@/components/paged-list";
import { useAssets } from "@/mocks/assets";
import { StatTile } from "@/components/charts";
import { ChatTabs } from "@/components/chat-tabs";
import { ensureSiteChats, type Participant } from "@/mocks/chat";
import { SITE_STATUSES, setSiteStatus, siteBalance, useConstruction } from "@/mocks/construction";
import { hoursOfSite, useHrm } from "@/mocks/hrm";
import { filesAt, useFiles } from "@/mocks/files";
import { ordersOfSite, useOrders } from "@/mocks/orders";
import { useSchedule } from "@/mocks/schedule";
import { isLate, useTasks } from "@/mocks/tasks";
import { tripsOfSite, useTrips } from "@/mocks/trips";
import { daysBetween, today } from "@/mocks/util";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { TripStatusBadge } from "@/pages/construction/trips";
import { NotFoundPage } from "@/pages/not-found";

/** A block of the site page. A block whose page the person may not open (`to`) is not on the page at all, not shown empty. */
function Block({ id, title, action, to, children }: { id: string; title: string; action?: ReactNode; to?: string; children: ReactNode }) {
  const can = useCanOpen();
  if (to !== undefined && !can(to)) return null;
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
  const { t: td } = useTranslation("diary");
  const { date, number, moneyOf, canSee } = useFormat();
  const money = moneyOf("construction.sites.finance");
  const { siteId } = useParams();
  const construction = useConstruction();
  const { sites, diary, deliveries, defects } = construction;
  const hrm = useHrm();
  const { steps } = useSchedule();
  const { assets } = useAssets();
  const orders = useOrders();
  const trips = useTrips();
  const taskState = useTasks();
  const fileState = useFiles();
  const site = sites.find((s) => s.id === siteId);
  // Every site starts with its two conversations: the crew, and the owners with the investor.
  useEffect(() => {
    if (site) ensureSiteChats({ scope: site.projectId ?? site.id, name: site.name, customer: site.customer ? { id: site.customer.id, name: site.customer.name } : null });
  }, [site]);
  if (!site) return <NotFoundPage />;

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
  const siteOrders = ordersOfSite(orders, site.id).sort((a, b) => b.createdOn.localeCompare(a.createdOn));
  const siteTrips = tripsOfSite(trips, site.id).sort((a, b) => b.date.localeCompare(a.date));
  const siteTasks = taskState.tasks.filter((x) => x.site?.id === site.id && x.status !== "done");
  const siteFiles = filesAt(fileState, "site", site.id);
  // The people a chat of this site may be opened with: whoever worked, is planned or drove for it, its investor and the
  // dealers it orders from.
  const tied = new Set<string>([
    ...diary.filter((d) => d.siteId === site.id).flatMap((d) => d.workers.map((w) => w.id)),
    ...siteSteps.flatMap((x) => x.workers.map((w) => w.id)),
    ...siteTrips.flatMap((x) => x.workers.map((w) => w.id)),
    ...(site.customer ? [site.customer.id] : []),
    ...siteOrders.flatMap((o) => (o.merchant ? [o.merchant.id] : [])),
    ...siteTrips.flatMap((x) => (x.stop ? [x.stop.merchantId] : [])),
  ]);
  const tiedToSite = (p: Participant) => tied.has(p.id);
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
            <Link plain to={`/crm/customers/${site.customer.id}`} className="text-primary-text hover:underline">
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
          <Link plain to={`/quotes/projects/${site.projectId}`} className="font-medium text-primary-text hover:underline">
            {t("sites.fromQuote")}
          </Link>
        </p>
      )}

      {canSee("construction.sites.finance") && (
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
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Block
          id="b-diary"
          to="/construction/diary"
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
            <PagedList
              items={entries}
              render={(e) => (
                <li className="text-base">
                  <span className="font-medium">{date(e.date)}</span>: {e.work}
                </li>
              )}
            />
          )}
          <Link to={`/construction/diary?site=${site.id}`} className={linkClass}>
            {t("sites.block.allEntries")}
          </Link>
          <Link to={`/construction/sites/${site.id}/intro`} className={linkClass}>
            {td("intro.open")}
          </Link>
        </Block>

        <Block
          id="b-defects"
          to="/construction/defects"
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
          <PagedList
            items={openDefects}
            render={(d) => (
              <li>
                <Link to={`/construction/defects/${d.id}`} className="text-base text-primary-text hover:underline">
                  {d.title}
                </Link>
              </li>
            )}
          />
          <Link to={`/construction/defects?site=${site.id}`} className={linkClass}>
            {t("sites.block.allDefects")}
          </Link>
        </Block>

        <Block
          id="b-deliveries"
          to="/construction/deliveries"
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
                  <Link plain to={`/hrm/${w.kind === "employee" ? "employees" : w.kind === "subcontractor" ? "subcontractors" : "students"}/${w.id}`} className="hover:underline">
                    {w.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="text-base">{t("sites.block.hours", { hours: number(hours) })}</p>
          {onSite.length > 0 && <p className="text-base text-muted-foreground">{t("sites.block.assets", { names: onSite.map((a) => a.name).join(", ") })}</p>}
        </Block>

        <Block id="b-schedule" to="/schedule/planner" title={t("sites.block.schedule")}>
          {siteSteps.length === 0 ? (
            <p className="text-muted-foreground">{t("sites.block.noSteps")}</p>
          ) : (
            <PagedList
              items={siteSteps}
              render={(s) => (
                <li className="text-base">
                  <Link to={`/schedule/planner/${s.id}`} className="text-primary-text hover:underline">
                    {s.title}
                  </Link>{" "}
                  <span className="text-sm text-muted-foreground">
                    {date(s.startOn)} – {date(s.endOn)}
                  </span>
                </li>
              )}
            />
          )}
          <Link to={`/schedule/planner/new?site=${site.id}`} className={linkClass}>
            {t("sites.block.addStep")}
          </Link>
        </Block>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Block
          id="b-orders"
          to="/construction/orders"
          title={t("sites.block.orders")}
          action={
            <Button asChild size="sm" variant="outline" className="min-h-[var(--control-h)]">
              <Link to={`/construction/orders/new?site=${site.id}`}>
                <Plus aria-hidden="true" />
                {t("sites.block.addOrder")}
              </Link>
            </Button>
          }
        >
          <p className="text-base">{t("sites.block.orderCount", { count: siteOrders.filter((o) => o.status !== "done").length })}</p>
          <PagedList
            items={siteOrders}
            render={(o) => (
              <li className="flex flex-wrap items-center gap-2">
                <Link to={`/construction/orders/${o.id}`} className="text-base text-primary-text hover:underline">
                  {o.number} · {o.title}
                </Link>
                <OrderStatusBadge status={o.status} />
              </li>
            )}
          />
          <Link to={`/construction/orders?site=${site.id}`} className={linkClass}>
            {t("sites.block.allOrders")}
          </Link>
        </Block>

        <Block
          id="b-trips"
          to="/construction/trips"
          title={t("sites.block.trips")}
          action={
            <Button asChild size="sm" variant="outline" className="min-h-[var(--control-h)]">
              <Link to={`/construction/trips/new?site=${site.id}`}>
                <Plus aria-hidden="true" />
                {t("sites.block.addTrip")}
              </Link>
            </Button>
          }
        >
          <p className="text-base">{t("sites.block.tripCount", { count: siteTrips.filter((x) => x.status === "planned").length })}</p>
          <PagedList
            items={siteTrips}
            render={(x) => (
              <li className="flex flex-wrap items-center gap-2">
                <Link to={`/construction/trips/${x.id}`} className="text-base text-primary-text hover:underline">
                  {x.number} · {x.purpose}
                </Link>
                <TripStatusBadge status={x.status} />
              </li>
            )}
          />
          <Link to={`/construction/trips?site=${site.id}`} className={linkClass}>
            {t("sites.block.allTrips")}
          </Link>
        </Block>

        <Block
          id="b-tasks"
          to="/construction/tasks"
          title={t("sites.block.tasks")}
          action={
            <Button asChild size="sm" variant="outline" className="min-h-[var(--control-h)]">
              <Link to={`/construction/tasks/new?site=${site.id}`}>
                <Plus aria-hidden="true" />
                {t("sites.block.addTask")}
              </Link>
            </Button>
          }
        >
          <p className="text-base">{t("sites.block.taskCount", { count: siteTasks.length })}</p>
          <PagedList
            items={siteTasks}
            render={(x) => (
              <li>
                <Link to={`/construction/tasks/${x.id}`} className="text-base text-primary-text hover:underline">
                  {x.title}
                </Link>
                {isLate(x) && <span className="text-sm text-muted-foreground"> · {t("tasks.late")}</span>}
              </li>
            )}
          />
          <Link to={`/construction/tasks?site=${site.id}`} className={linkClass}>
            {t("sites.block.allTasks")}
          </Link>
        </Block>

        <Block
          id="b-files"
          title={t("sites.block.files")}
          action={
            <Button asChild size="sm" variant="outline" className="min-h-[var(--control-h)]">
              <Link to={`/construction/sites/${site.id}/files`}>
                <Plus aria-hidden="true" />
                {t("sites.block.addFile")}
              </Link>
            </Button>
          }
        >
          <p className="text-base">{t("sites.block.fileCount", { count: siteFiles.length })}</p>
          <PagedList
            items={siteFiles}
            render={(f) => (
              <li className="truncate text-base">{f.name}</li>
            )}
          />
          <Link to={`/construction/sites/${site.id}/files`} className={linkClass}>
            {t("sites.block.allFiles")}
          </Link>
        </Block>
      </div>

      <section aria-labelledby="b-chat" className="space-y-3">
        <h2 id="b-chat" className="font-display text-xl font-semibold">
          {t("sites.block.chat")}
        </h2>
        <ChatTabs scope={site.projectId ?? site.id} allow={tiedToSite} />
      </section>
    </div>
  );
}
