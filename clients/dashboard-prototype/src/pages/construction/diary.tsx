import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Camera, ChevronRight, NotebookPen, Pencil, Plus, Trash2, TriangleAlert, Users, Wrench } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { NativeSelect } from "@/components/controls";
import { EntityPageHeader } from "@/components/list";
import { Crumbs } from "@/components/form-kit";
import { useSiteTrail } from "@/components/site-trail";
import { DataList, DataRow, EmptyState, ListToolbar, RowAction } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { WEATHER } from "@/components/weather";
import { deleteDiaryEntry, useConstruction, type DiaryEntry } from "@/mocks/construction";

// The site diary: one entry per site and day. Who worked and with which tools is chosen from HRM's and Assets' lists and
// kept in the entry; saving it tells HRM, which records the hours of those people for that day.
export function DiaryPage() {
  const { t } = useTranslation("diary");
  const { date } = useFormat();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { diary, sites } = useConstruction();
  const site = params.get("site") ?? "all";
  const { trail, query: siteQuery } = useSiteTrail("diary");
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState<DiaryEntry | null>(null);
  const nameOf = (id: string) => sites.find((s) => s.id === id)?.name ?? "";

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return diary
      .filter((d) => site === "all" || d.siteId === site)
      .filter((d) => needle === "" || `${d.work} ${d.issues} ${nameOf(d.siteId)} ${d.workers.map((w) => w.name).join(" ")}`.toLowerCase().includes(needle))
      .sort((a, b) => b.date.localeCompare(a.date));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diary, site, query, sites]);

  const newHref = site === "all" ? "/construction/diary/new" : `/construction/diary/new?site=${site}`;
  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={newHref}>
        <Plus aria-hidden="true" />
        {t("new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      {trail && <Crumbs items={trail} />}
      <EntityPageHeader icon={NotebookPen} title={t("title")} description={t("description")}>
        {add}
      </EntityPageHeader>

      <ListToolbar search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }}>
        <NativeSelect aria-label={t("filter.label")} value={site} onChange={(e) => (e.target.value === "all" ? setParams({}) : setParams({ site: e.target.value }))} className="w-full sm:w-auto sm:max-w-72">
          <option value="all">{t("filter.all")}</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </ListToolbar>

      {/* The cover sheet is the first page of a site's diary, so it opens from here, once the site is chosen. */}
      {site === "all" ? (
        <p className="text-base text-muted-foreground">{t("intro.choose")}</p>
      ) : (
        <Link to={`/construction/diary/intro?site=${site}`} className="flex min-h-[var(--control-h)] items-center gap-3 border-y border-border py-[var(--list-row-py)] text-[length:var(--type-row)] font-bold hover:bg-accent sm:px-2">
          <span className="min-w-0 flex-1">{t("intro.open")}</span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      )}

      {visible.length === 0 ? (
        <EmptyState title={t("empty.title")} hint={t("empty.hint")} action={add} />
      ) : (
        <DataList>
          {visible.map((entry) => {
            const Icon = WEATHER[entry.weather];
            return (
              <DataRow
                key={entry.id}
                title={date(entry.date)}
                meta={nameOf(entry.siteId)}
                actions={
                  <>
                    <RowAction label={t("edit", { date: date(entry.date) })} onClick={() => void navigate(`/construction/diary/${entry.id}/edit${siteQuery}`)}>
                      <Pencil aria-hidden="true" />
                    </RowAction>
                    <RowAction label={t("delete.action", { date: date(entry.date) })} onClick={() => setDeleting(entry)}>
                      <Trash2 aria-hidden="true" />
                    </RowAction>
                  </>
                }
                body={
                  <div className="space-y-2">
                    <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-base">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon className="size-5" aria-hidden="true" />
                        {t(`weather.${entry.weather}`)}, {t("temperature", { value: entry.temperature })}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="size-5 shrink-0" aria-hidden="true" />
                        {entry.workers.length === 0 ? t("noWorkers") : entry.workers.map((w) => w.name).join(", ")}
                      </span>
                      {entry.photos > 0 && (
                        <span className="inline-flex items-center gap-1.5">
                          <Camera className="size-5" aria-hidden="true" />
                          {t("photos", { count: entry.photos })}
                        </span>
                      )}
                    </p>
                    {entry.assets.length > 0 && (
                      <p className="inline-flex items-center gap-1.5 text-base text-muted-foreground">
                        <Wrench className="size-5" aria-hidden="true" />
                        {entry.assets.map((a) => a.name).join(", ")}
                      </p>
                    )}
                    <p className="whitespace-pre-line text-base leading-relaxed">{entry.work}</p>
                    {entry.issues && (
                      <p className="mark-stroke flex items-start gap-2 rounded-sm py-1.5 pl-4 pr-2 text-base font-medium">
                        <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                        <span>
                          <span className="sr-only">{t("issues")}: </span>
                          {entry.issues}
                        </span>
                      </p>
                    )}
                  </div>
                }
              />
            );
          })}
        </DataList>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("delete.title", { date: deleting ? date(deleting.date) : "" })}
        description={t("delete.hint")}
        confirmLabel={t("delete.confirm")}
        onConfirm={() => {
          if (deleting) {
            deleteDiaryEntry(deleting.id);
            toast(t("toast.deleted"));
          }
        }}
      />
    </div>
  );
}
