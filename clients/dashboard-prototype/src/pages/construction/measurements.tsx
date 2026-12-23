import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Plus, Receipt, Ruler, Trash2 } from "lucide-react";
import { Button, Input } from "@trislabcompany/framework-ui";
import { ShareBar, StatTile } from "@/components/charts";
import { NativeSelect } from "@/components/controls";
import { EntityPageHeader } from "@/components/list";
import { NumberInput } from "@/components/number-input";
import { useFormat } from "@/hooks/use-format";
import { certifyMeasures, deleteMeasure, measuresOf, saveMeasure, setMeasured, toInvoice, useConstruction } from "@/mocks/construction";
import { useFinance } from "@/mocks/finance";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";

// The book of measured quantities (obračun količin) of one site: what the contract says, what is built so far, and what
// has been invoiced. What is built and not yet invoiced is the next interim invoice; one button certifies it, and Finance
// gets a draft invoice for that amount. The page reads Finance only to know whether the site has a quote to invoice against.
export function MeasurementsPage() {
  const { t } = useTranslation("construction");
  const { moneyOf, number, canSee } = useFormat();
  const money = moneyOf("construction.measurements.amounts");
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const construction = useConstruction();
  const finance = useFinance();
  const sites = construction.sites.filter((s) => s.status !== "closed");
  const siteId = params.get("site") ?? sites.find((s) => construction.measures.some((m) => m.siteId === s.id))?.id ?? sites[0]?.id ?? "";
  const site = sites.find((s) => s.id === siteId);
  const lines = measuresOf(construction, siteId);
  const paged = usePaged(lines, siteId);
  const next = toInvoice(lines);
  const contractTotal = lines.reduce((s, l) => s + l.contractQty * l.unitPrice, 0);
  const builtTotal = lines.reduce((s, l) => s + l.measuredQty * l.unitPrice, 0);
  const canInvoice = Boolean(site && finance.billable.some((b) => b.quote.projectId === (site.projectId ?? site.id)));
  const [draft, setDraft] = useState({ description: "", unit: "m²", unitPrice: 0, contractQty: 0 });
  const [tried, setTried] = useState(false);

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Ruler} title={t("meas.title")} description={t("meas.description")} />
      <label className="block max-w-md space-y-1 text-sm font-medium">
        {t("filter.site")}
        <NativeSelect value={siteId} onChange={(e) => setParams({ site: e.target.value })}>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </label>

      {canSee("construction.measurements.amounts") && <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label={t("meas.contract")} value={money(contractTotal)} hint={t("meas.contractHint")} />
        <StatTile label={t("meas.built")} value={money(builtTotal)} hint={contractTotal > 0 ? t("meas.builtHint", { percent: Math.round((builtTotal / contractTotal) * 100) }) : undefined} tone="good" />
        <StatTile label={t("meas.next")} value={money(next)} hint={t("meas.nextHint")} tone={next > 0 ? "warn" : undefined} />
      </div>}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          className="min-h-[var(--control-h)]"
          disabled={next <= 0 || !canInvoice}
          onClick={() => {
            const net = certifyMeasures(siteId);
            if (net > 0) {
              toast.success(t("meas.invoiced", { amount: money(net) }));
              void navigate("/finance/invoices");
            }
          }}
        >
          <Receipt aria-hidden="true" />
          {t("meas.invoice")}
        </Button>
        {!canInvoice && site && <p className="text-sm text-muted-foreground">{t("meas.noQuote")}</p>}
        {site && (
          <Link to={`/construction/sites/${site.id}`} className="text-base font-medium text-primary-text hover:underline">
            {t("meas.openSite")}
          </Link>
        )}
      </div>

      {lines.length === 0 ? (
        <p className="rounded-md border border-dashed border-border-strong p-6 text-base text-muted-foreground">{t("meas.empty")}</p>
      ) : (
        <>
        <ul className="zebra divide-y divide-border rounded-md border border-border bg-card">
          {paged.rows.map((l) => (
            <li key={l.id} className="space-y-3 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-medium">{l.description}</p>
                  <p className="text-sm text-muted-foreground">{t("meas.lineFacts", { price: money(l.unitPrice), unit: l.unit, contract: number(l.contractQty), invoiced: number(l.invoicedQty) })}</p>
                </div>
                <Button variant="ghost" size="icon" className="size-[var(--control-h)] shrink-0" aria-label={t("meas.remove", { name: l.description })} onClick={() => deleteMeasure(l.id)}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
              <ShareBar label={t("meas.progress")} value={l.measuredQty} total={l.contractQty} text={`${number(l.measuredQty)} / ${number(l.contractQty)} ${l.unit}`} />
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-40 space-y-1">
                  <p className="text-sm font-medium">{t("meas.measured", { unit: l.unit })}</p>
                  <NumberInput value={l.measuredQty} label={t("meas.measuredOf", { name: l.description })} onCommit={(value) => setMeasured(l.id, value)} />
                </div>
                <p className="pb-2 text-base tabular-nums">{t("meas.lineNext", { amount: money(Math.max(0, l.measuredQty - l.invoicedQty) * l.unitPrice) })}</p>
              </div>
            </li>
          ))}
        </ul>
        <Pager {...paged.pager} />
        </>
      )}

      {site && (
        <form
          noValidate
          className="max-w-2xl space-y-3 rounded-md border border-border p-4"
          onSubmit={(event) => {
            event.preventDefault();
            setTried(true);
            if (draft.description.trim() === "") return;
            saveMeasure({ siteId, description: draft.description.trim(), unit: draft.unit.trim() || "m²", unitPrice: draft.unitPrice, contractQty: draft.contractQty });
            toast.success(t("meas.added"));
            setDraft({ ...draft, description: "", unitPrice: 0, contractQty: 0 });
            setTried(false);
          }}
        >
          <h2 className="font-display text-xl font-semibold">{t("meas.addTitle")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium sm:col-span-2">
              {t("meas.work")}
              <Input value={draft.description} aria-invalid={tried && draft.description.trim() === ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="h-[var(--control-h)] text-base" />
            </label>
            <label className="space-y-1 text-sm font-medium">
              {t("meas.unit")}
              <Input value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} className="h-[var(--control-h)] text-base" />
            </label>
            <div className="space-y-1">
              <p className="text-sm font-medium">{t("meas.unitPrice")}</p>
              <NumberInput value={draft.unitPrice} label={t("meas.unitPrice")} onCommit={(unitPrice) => setDraft((d) => ({ ...d, unitPrice }))} className="text-left" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">{t("meas.contractQty")}</p>
              <NumberInput value={draft.contractQty} label={t("meas.contractQty")} onCommit={(contractQty) => setDraft((d) => ({ ...d, contractQty }))} className="text-left" />
            </div>
          </div>
          {tried && draft.description.trim() === "" && <p className="text-sm font-medium text-destructive">{t("meas.required")}</p>}
          <Button type="submit" className="min-h-[var(--control-h)] w-full sm:w-auto">
            <Plus aria-hidden="true" />
            {t("meas.add")}
          </Button>
        </form>
      )}
    </div>
  );
}
