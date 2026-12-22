import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Printer } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { Fact, FormPage, FormSection, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { introOf, saveIntro, siteById, useConstruction } from "@/mocks/construction";
import { NotFoundPage } from "@/pages/not-found";

// The first page of the construction diary, the way the official form has it (*uvodni list*): the building as the permit
// names it, the investor, the contractor with the people responsible, and the design for the permit. The investor is the
// site's customer, so it is not typed again. It is filled once, then printed with the diary.
export function IntroSheetPage() {
  const { t } = useTranslation("construction");
  const { t: tc } = useTranslation("common");
  const navigate = useNavigate();
  const { siteId } = useParams();
  const state = useConstruction();
  const site = siteById(state, siteId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState(() => introOf(state, siteId));
  if (!site) return <NotFoundPage />;
  const missing = form.purpose.trim() === "" || form.contractor.trim() === "";
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value });

  return (
    <FormPage
      title={t("intro.title")}
      description={t("intro.hint", { name: site.name })}
      backTo={`/construction/sites/${site.id}`}
      backLabel={site.name}
      submitLabel={t("intro.save")}
      extra={
        <Button type="button" variant="outline" className="min-h-[var(--control-h)] flex-1 sm:flex-none" onClick={() => window.print()}>
          <Printer aria-hidden="true" />
          {t("intro.print")}
        </Button>
      }
      onSubmit={() => {
        attempt();
        if (missing) return false;
        saveIntro(site.id, form);
        toast.success(t("intro.saved"));
        void navigate(`/construction/sites/${site.id}`);
      }}
    >
      <FormSection title={t("intro.s1")}>
        <TextField label={t("intro.purpose")} required value={form.purpose} onChange={set("purpose")} error={tried && form.purpose.trim() === "" && tc("form.required")} autoFocus />
        <TextField label={t("intro.place")} value={form.place} onChange={set("place")} />
        <TextField label={t("intro.buildKind")} value={form.buildKind} onChange={set("buildKind")} />
      </FormSection>
      <FormSection title={t("intro.s2")}>
        {site.customer ? (
          <dl className="grid gap-4 sm:grid-cols-2">
            <Fact label={t("intro.investor")}>
              <Link to={`/crm/customers/${site.customer.id}`} className="text-primary-text hover:underline">
                {site.customer.name}
              </Link>
            </Fact>
            <Fact label={t("intro.investorAddress")}>{site.customer.address || "–"}</Fact>
          </dl>
        ) : (
          <p className="text-base text-muted-foreground">{t("intro.noInvestor")}</p>
        )}
      </FormSection>
      <FormSection title={t("intro.s3")}>
        <TextField label={t("intro.contractor")} required value={form.contractor} onChange={set("contractor")} error={tried && form.contractor.trim() === "" && tc("form.required")} />
        <TextField label={t("intro.workLead")} hint={t("intro.nameHint")} value={form.workLead} onChange={set("workLead")} />
        <TextField label={t("intro.siteManager")} hint={t("intro.nameHint")} value={form.siteManager} onChange={set("siteManager")} />
        <TextAreaField label={t("intro.partLeads")} hint={t("intro.partLeadsHint")} value={form.partLeads} onChange={set("partLeads")} />
      </FormSection>
      <FormSection title={t("intro.s4")}>
        <TextAreaField label={t("intro.design")} hint={t("intro.designHint")} value={form.design} onChange={set("design")} />
      </FormSection>
    </FormPage>
  );
}
