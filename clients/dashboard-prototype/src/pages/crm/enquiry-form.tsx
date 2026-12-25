import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Handshake } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { FormPage, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { ENQUIRY_SOURCES, ENQUIRY_STAGES, enquiryById, saveEnquiry, winEnquiry, useCrm, type EnquirySource, type EnquiryStage } from "@/mocks/crm";

// One page for a new enquiry and for working on one: /crm/enquiries/new and /crm/enquiries/:id. "Won: start a quote" makes
// the person a customer (once) and tells Quotes to start a project of it.
export function EnquiryFormPage() {
  const { t } = useTranslation("crm");
  const { t: tc } = useTranslation("common");
  const { enquiryId } = useParams();
  const navigate = useNavigate();
  const state = useCrm();
  const existing = enquiryById(state, enquiryId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    title: existing?.title ?? "",
    name: existing?.name ?? "",
    email: existing?.email ?? "",
    phone: existing?.phone ?? "",
    address: existing?.address ?? "",
    source: (existing?.source ?? "phone") as EnquirySource,
    stage: (existing?.stage ?? "new") as EnquiryStage,
    note: existing?.note ?? "",
  });
  const set = <K extends keyof typeof form>(key: K) => (value: (typeof form)[K]) => setForm({ ...form, [key]: value });
  const missing = { title: form.title.trim() === "", name: form.name.trim() === "" };
  const open = existing && existing.stage !== "won";

  return (
    <FormPage
      title={existing ? t("enq.form.titleEdit", { title: existing.title }) : t("enq.form.titleNew")}
      description={t("enq.form.hint")}
      backTo="/crm/enquiries"
      backLabel={t("enq.title")}
      submitLabel={t("enq.form.save")}
      extra={
        <>
          {open && (
            <Button
              type="button"
              variant="outline"
              className="min-h-[var(--control-h)]"
              onClick={() => {
                const customer = winEnquiry(existing.id);
                if (!customer) return;
                toast.success(t("enq.form.won", { name: customer.name }));
                void navigate("/quotes/projects");
              }}
            >
              <Handshake aria-hidden="true" />
              {t("enq.form.win")}
            </Button>
          )}
          {existing?.customerId && (
            <Button asChild variant="ghost" className="min-h-[var(--control-h)]">
              <Link to={`/crm/customers/${existing.customerId}`}>{t("enq.form.customer")}</Link>
            </Button>
          )}
        </>
      }
      onSubmit={() => {
        attempt();
        if (missing.title || missing.name) return false;
        saveEnquiry({ ...form, title: form.title.trim(), name: form.name.trim(), id: existing?.id });
        toast.success(t("enq.form.saved"));
        void navigate("/crm/enquiries");
      }}
    >
      <TextField label={t("enq.form.what")} required value={form.title} onChange={set("title")} error={tried && missing.title && tc("form.required")} autoFocus />
      <TextField label={t("enq.form.who")} required value={form.name} onChange={set("name")} error={tried && missing.name && tc("form.required")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("form.email")} type="email" inputMode="email" value={form.email} onChange={set("email")} />
        <TextField label={t("form.phone")} type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} />
      </div>
      <TextField label={t("form.address")} value={form.address} onChange={set("address")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label={t("enq.form.source")} value={form.source} onChange={(v) => set("source")(v as EnquirySource)} options={ENQUIRY_SOURCES.map((s) => ({ id: s, label: t(`enq.source.${s}`) }))} />
        <SelectField label={t("enq.stage")} value={form.stage} onChange={(v) => set("stage")(v as EnquiryStage)} options={ENQUIRY_STAGES.map((s) => ({ id: s, label: t(`enq.stage.${s}`) }))} />
      </div>
      <TextAreaField label={t("form.note")} value={form.note} onChange={set("note")} />
    </FormPage>
  );
}
