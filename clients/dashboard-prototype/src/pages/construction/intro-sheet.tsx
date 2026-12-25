import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSiteTrail } from "@/components/site-trail";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Printer } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { Fact, FormPage, FormSection, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { EngineerSearch } from "@/components/engineer-search";
import { engineerLine } from "@/mocks/engineers";
import { introOf, saveIntro, siteById, useConstruction } from "@/mocks/construction";
import type { Engineer } from "@/mocks/engineers";
import { NotFoundPage } from "@/pages/not-found";

// The first page of the construction diary, the way the official form has it (*uvodni list*): the building as the permit
// names it, the investor, the contractor with the people responsible, and the design for the permit. The investor is the
// site's customer, so it is not typed again. It is filled once, then printed with the diary.
export function IntroSheetPage() {
  const { t } = useTranslation("diary");
  const { t: tp } = useTranslation("procurement");
  const { t: tc } = useTranslation("common");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const siteId = params.get("site") ?? undefined;
  const { trail, list } = useSiteTrail("diary", t("intro.title"));
  const state = useConstruction();
  const site = siteById(state, siteId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState(() => introOf(state, siteId));
  if (!site) return <NotFoundPage />;
  const missing = form.purpose.trim() === "" || form.contractor.trim() === "";
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value });
  // An engineer chosen in the register writes their details into the field, as the form wants them.
  const fill = (key: keyof typeof form) => (x: Engineer) => setForm({ ...form, [key]: engineerLine(x, tp(`engineers.title.${x.title}`)) });

  return (
    <FormPage
      title={t("intro.title")}
      description={t("intro.hint", { name: site.name })}
      backTo={list}
      backLabel={site.name}
      trail={trail}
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
        void navigate(list);
      }}
    >
      <FormSection title={t("intro.s1")}>
        <TextField label={t("intro.purpose")} required value={form.purpose} onChange={set("purpose")} error={tried && form.purpose.trim() === "" && tc("form.required")} autoFocus />
        <TextField label={t("intro.place")} value={form.place} onChange={set("place")} />
        <TextField label={t("intro.buildKind")} value={form.buildKind} onChange={set("buildKind")} />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label={t("intro.permitNumber")} value={form.permitNumber} onChange={set("permitNumber")} />
          <TextField label={t("intro.permitDate")} type="date" value={form.permitDate} onChange={set("permitDate")} />
          <TextField label={t("intro.permitAuthority")} value={form.permitAuthority} onChange={set("permitAuthority")} />
        </div>
      </FormSection>
      <FormSection title={t("intro.s2")}>
        {site.customer ? (
          <dl className="grid gap-4 sm:grid-cols-2">
            <Fact label={t("intro.investor")}>
              <Link plain to={`/crm/customers/${site.customer.id}`} className="text-primary-text hover:underline">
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
        <TextField label={t("intro.contractRef")} hint={t("intro.contractRefHint")} value={form.contractRef} onChange={set("contractRef")} />
        <TextField label={t("intro.workLead")} hint={t("intro.nameHint")} value={form.workLead} onChange={set("workLead")} />
        <EngineerSearch label={t("intro.workLead")} onPick={fill("workLead")} />
        <TextField label={t("intro.siteManager")} hint={t("intro.nameHint")} value={form.siteManager} onChange={set("siteManager")} />
        <EngineerSearch label={t("intro.siteManager")} onPick={fill("siteManager")} />
        <TextAreaField label={t("intro.partLeads")} hint={t("intro.partLeadsHint")} value={form.partLeads} onChange={set("partLeads")} />
      </FormSection>
      <FormSection title={t("intro.s4")}>
        <TextAreaField label={t("intro.design")} hint={t("intro.designHint")} value={form.design} onChange={set("design")} />
        <EngineerSearch label={t("intro.design")} onPick={fill("design")} />
      </FormSection>
      <FormSection title={t("intro.s5")}>
        <TextField label={t("intro.supervisor")} hint={t("intro.nameHint")} value={form.supervisor} onChange={set("supervisor")} />
        <EngineerSearch label={t("intro.supervisor")} onPick={fill("supervisor")} />
        <TextField label={t("intro.safetyCoordinator")} hint={t("intro.nameHint")} value={form.safetyCoordinator} onChange={set("safetyCoordinator")} />
        <EngineerSearch label={t("intro.safetyCoordinator")} onPick={fill("safetyCoordinator")} />
        <TextField label={t("intro.safetyPlanNo")} value={form.safetyPlanNo} onChange={set("safetyPlanNo")} />
        <TextField label={t("intro.diaryKeeper")} hint={t("intro.diaryKeeperHint")} value={form.diaryKeeper} onChange={set("diaryKeeper")} />
      </FormSection>
    </FormPage>
  );
}
