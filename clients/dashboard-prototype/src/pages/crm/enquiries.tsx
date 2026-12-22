import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Funnel, Plus } from "lucide-react";
import { Badge, Button, cn } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { ENQUIRY_STAGES, useCrm, type EnquiryStage } from "@/mocks/crm";

type Filter = "open" | "all" | EnquiryStage;
const TONE: Record<EnquiryStage, "outline" | "info" | "warning" | "brand" | "success" | "danger"> = { new: "info", contacted: "outline", visit: "warning", quoted: "brand", won: "success", lost: "danger" };

// The requests of people who may become customers, from the first call to a job won (or lost). A row opens its page; won
// there makes the person a customer and starts a project in Quotes. A strip above the list counts each stage and filters by it.
export function EnquiriesPage() {
  const { t } = useTranslation("crm");
  const { date } = useFormat();
  const { enquiries } = useCrm();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("open");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return enquiries
      .filter((e) => (filter === "all" ? true : filter === "open" ? e.stage !== "won" && e.stage !== "lost" : e.stage === filter))
      .filter((e) => needle === "" || `${e.title} ${e.name} ${e.address}`.toLowerCase().includes(needle))
      .sort((a, b) => b.receivedOn.localeCompare(a.receivedOn));
  }, [enquiries, query, filter]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/crm/enquiries/new">
        <Plus aria-hidden="true" />
        {t("enq.new")}
      </Link>
    </Button>
  );
  const chip = (active: boolean) =>
    cn(
      "min-h-[var(--control-h)] rounded-md border px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      active ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card hover:bg-accent",
    );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Funnel} title={t("enq.title")} description={t("enq.description")}>
        {add}
      </EntityPageHeader>
      <div role="group" aria-label={t("enq.stage")} className="flex flex-wrap gap-1">
        {(["open", ...ENQUIRY_STAGES, "all"] as Filter[]).map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={chip(filter === f)}>
            {t(`enq.filter.${f}`)}
            <span className="ml-1.5 text-sm opacity-80">
              {f === "all" ? enquiries.length : f === "open" ? enquiries.filter((e) => e.stage !== "won" && e.stage !== "lost").length : enquiries.filter((e) => e.stage === f).length}
            </span>
          </button>
        ))}
      </div>
      <ListToolbar search={{ value: query, onChange: setQuery, label: t("enq.search.label"), placeholder: t("enq.search.placeholder") }} />
      {enquiries.length === 0 ? (
        <EmptyState title={t("enq.empty.title")} hint={t("enq.empty.hint")} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={t("enq.noResults.title")} hint={t("enq.noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((e) => (
            <DataRow
              key={e.id}
              to={`/crm/enquiries/${e.id}`}
              title={e.title}
              badge={<Badge variant={TONE[e.stage]}>{t(`enq.stage.${e.stage}`)}</Badge>}
              meta={`${e.name} · ${e.address}`}
              aside={
                <span className="text-sm text-muted-foreground">
                  {t(`enq.source.${e.source}`)} · {date(e.receivedOn)}
                </span>
              }
            />
          ))}
        </DataList>
      )}
    </div>
  );
}
