import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Funnel, Plus } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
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

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Funnel} title={t("enq.title")} description={t("enq.description")}>
        {add}
      </EntityPageHeader>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("enq.search.label"), placeholder: t("enq.search.placeholder") }}
        filter={{
          value: filter,
          onChange: (f) => setFilter(f as Filter),
          label: t("enq.stage"),
          options: (["open", ...ENQUIRY_STAGES, "all"] as Filter[]).map((f) => ({
            id: f,
            label: `${t(`enq.filter.${f}`)} ${f === "all" ? enquiries.length : f === "open" ? enquiries.filter((e) => e.stage !== "won" && e.stage !== "lost").length : enquiries.filter((e) => e.stage === f).length}`,
          })),
        }}
      />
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
