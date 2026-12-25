import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ExpiryEditor } from "@/components/expiry-editor";
import { FilesPanel } from "@/components/files-panel";
import { FormPage, FormSection, SelectField, TextField, useTried } from "@/components/form-kit";
import { useFormat } from "@/hooks/use-format";
import type { Expiry } from "@/lib/expiry";
import { EXPIRY_KINDS, GROUP_OF, assetById, saveAsset, useAssets, type AssetGroup, type AssetKind } from "@/mocks/assets";
import { listSiteRefs, useConstruction } from "@/mocks/construction";
import { listWorkerRefs, useHrm } from "@/mocks/hrm";

const KINDS: Record<AssetGroup, AssetKind[]> = { fleet: ["vehicle", "machine"], tools: ["tool"] };

// A vehicle, a machine or a tool: what it is, who holds it, the site it is on (both chosen from the other modules' lists
// and kept as snapshots), and every date that runs out, each with its own reminders (a vehicle has a registration and a
// vignette). Where it has been is its trail. /assets/fleet/new, /assets/tools/:id.
export function AssetFormPage({ group }: { group: AssetGroup }) {
  const { t } = useTranslation("assets");
  const { t: tc } = useTranslation("common");
  const { date } = useFormat();
  const { assetId } = useParams();
  const navigate = useNavigate();
  const state = useAssets();
  useHrm();
  useConstruction();
  const people = listWorkerRefs(["employee"]);
  const sites = listSiteRefs();
  const existing = assetById(state, assetId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    kind: existing?.kind ?? KINDS[group][0]!,
    name: existing?.name ?? "",
    identifier: existing?.identifier ?? "",
    expiries: (existing?.expiries ?? []) as Expiry[],
    holderId: existing?.holder?.id ?? "",
    siteId: existing?.site?.id ?? "",
  });
  const missing = form.name.trim() === "";

  return (
    <FormPage
      title={existing ? t("form.titleEdit", { name: existing.name }) : t(`${group}.new`)}
      description={t("form.hint")}
      backTo={`/assets/${group}`}
      backLabel={t(`${group}.title`)}
      submitLabel={t("form.save")}
      onSubmit={() => {
        attempt();
        if (missing) return false;
        saveAsset({
          kind: form.kind,
          name: form.name.trim(),
          identifier: form.identifier.trim(),
          expiries: form.expiries,
          holder: people.find((p) => p.id === form.holderId) ?? (form.holderId === existing?.holder?.id ? existing?.holder ?? null : null),
          site: sites.find((s) => s.id === form.siteId) ?? (form.siteId === existing?.site?.id ? existing?.site ?? null : null),
          id: existing?.id,
        });
        toast.success(t("form.saved", { name: form.name.trim() }));
        void navigate(`/assets/${GROUP_OF[form.kind]}`);
      }}
    >
      {KINDS[group].length > 1 && <SelectField label={t("form.kind")} value={form.kind} onChange={(v) => setForm({ ...form, kind: v as AssetKind })} options={KINDS[group].map((k) => ({ id: k, label: t(`kind.${k}`) }))} />}
      <TextField label={t("form.name")} required value={form.name} onChange={(name) => setForm({ ...form, name })} error={tried && missing && tc("form.required")} autoFocus />
      <TextField label={t("form.identifier")} hint={t("form.identifierHint")} value={form.identifier} onChange={(identifier) => setForm({ ...form, identifier })} />
      <ExpiryEditor value={form.expiries} onChange={(expiries) => setForm({ ...form, expiries })} kinds={EXPIRY_KINDS[form.kind].map((k) => ({ id: k, label: t(`expires.${k}`) }))} label={t("form.dates")} />
      <SelectField label={t("form.holder")} value={form.holderId} onChange={(holderId) => setForm({ ...form, holderId })} options={people.map((p) => ({ id: p.id, label: p.name }))} placeholder={existing?.holder && form.holderId === "" ? existing.holder.name : tc("form.none")} />
      <SelectField label={t("form.site")} value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} options={sites.map((s) => ({ id: s.id, label: s.name }))} placeholder={existing?.site && form.siteId === "" ? existing.site.name : tc("form.none")} />
      {existing && existing.trail.length > 0 && (
        <FormSection title={t("form.trail")}>
          <ol className="space-y-1 text-base">
            {[...existing.trail].reverse().map((m, i) => (
              <li key={`${m.on}-${i}`}>
                <span className="font-medium">{date(m.on)}</span>: {m.site ? m.site.name : t("yard")}
              </li>
            ))}
          </ol>
        </FormSection>
      )}
      {existing && <FilesPanel level="asset" refId={existing.id} refLabel={existing.name} kinds={["policy", "inspection", "certificate", "other"]} who="Luka Kranjc" />}
    </FormPage>
  );
}
