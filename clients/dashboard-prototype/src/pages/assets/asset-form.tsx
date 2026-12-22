import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FormPage, SelectField, TextField, useTried } from "@/components/form-kit";
import { EXPIRY_KINDS, GROUP_OF, assetById, saveAsset, useAssets, type AssetGroup, type AssetKind, type ExpiryKind } from "@/mocks/assets";
import { listSiteRefs, useConstruction } from "@/mocks/construction";
import { listWorkerRefs, useHrm } from "@/mocks/hrm";

const KINDS: Record<AssetGroup, AssetKind[]> = { fleet: ["vehicle", "machine"], tools: ["tool"] };

// A vehicle, a machine or a tool: what it is, who holds it, the site it is on (both chosen from the other modules' lists
// and kept as snapshots), and what expires when. /assets/fleet/new, /assets/tools/:id.
export function AssetFormPage({ group }: { group: AssetGroup }) {
  const { t } = useTranslation("assets");
  const { t: tc } = useTranslation("common");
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
    expires: (existing?.expires ?? (group === "fleet" ? "registration" : "inspection")) as ExpiryKind,
    expiresOn: existing?.expiresOn ?? "",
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
          expires: form.expires,
          expiresOn: form.expiresOn || null,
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
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label={t("form.expires")} value={form.expires} onChange={(expires) => setForm({ ...form, expires: expires as ExpiryKind })} options={EXPIRY_KINDS.map((e) => ({ id: e, label: t(`expires.${e}`) }))} />
        <TextField label={t("form.expiresOn")} type="date" value={form.expiresOn} onChange={(expiresOn) => setForm({ ...form, expiresOn })} />
      </div>
      <SelectField label={t("form.holder")} value={form.holderId} onChange={(holderId) => setForm({ ...form, holderId })} options={people.map((p) => ({ id: p.id, label: p.name }))} placeholder={existing?.holder && form.holderId === "" ? existing.holder.name : tc("form.none")} />
      <SelectField label={t("form.site")} value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} options={sites.map((s) => ({ id: s.id, label: s.name }))} placeholder={existing?.site && form.siteId === "" ? existing.site.name : tc("form.none")} />
    </FormPage>
  );
}
