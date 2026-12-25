import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Plus, UserRoundCheck } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { ChipPicker, FormPage, FormSection, SelectField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState } from "@/components/list-kit";
import { useConstruction } from "@/mocks/construction";
import { EXTERNAL_KINDS, accounts, effectiveRoles, fullName, inviteExternal, isExternal, setAccountSites, type AccountKind } from "@/prototype/access";
import { NotFoundPage } from "@/pages/not-found";

// Outside partners of the firm: the investors, architects and supervisors the owner invited to some sites. A role gives
// what they may do (open the site, register a defect); the sites listed here are their row-level grants and decide which
// rows of every module they reach: the others are not shown to them, not hidden in a page (src/mocks/row-access.ts).

type ExternalKind = Exclude<AccountKind, "staff">;

export function ExternalPage() {
  const { t } = useTranslation("access");
  const sites = useConstruction().sites;
  const people = accounts().filter(isExternal);
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? id;
  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/business/external/new">
        <Plus aria-hidden="true" />
        {t("external.invite")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={UserRoundCheck} title={t("external.title")} description={t("external.description")}>
        {add}
      </EntityPageHeader>
      {people.length === 0 ? (
        <EmptyState title={t("external.empty.title")} hint={t("external.empty.hint")} action={add} />
      ) : (
        <DataList>
          {people.map((p) => (
            <DataRow
              key={p.id}
              to={`/business/external/${p.id}`}
              title={fullName(p)}
              badge={<Badge variant="outline">{t(`external.kind.${p.kind}`)}</Badge>}
              meta={[p.company, p.siteIds.map(siteName).join(", ")].filter(Boolean).join(" · ") || t("external.noSites")}
              aside={<span className="block text-sm text-muted-foreground">{t("external.sitesCount", { count: p.siteIds.length })}</span>}
            />
          ))}
        </DataList>
      )}
    </div>
  );
}

export function ExternalFormPage() {
  const { personId } = useParams();
  const { t } = useTranslation("access");
  const navigate = useNavigate();
  const { tried, attempt } = useTried();
  const sites = useConstruction().sites;
  const existing = personId ? accounts().find((a) => a.id === personId && isExternal(a)) : undefined;

  const [email, setEmail] = useState(existing?.email ?? "");
  const [firstName, setFirstName] = useState(existing?.firstName ?? "");
  const [lastName, setLastName] = useState(existing?.lastName ?? "");
  const [company, setCompany] = useState(existing?.company ?? "");
  const [kind, setKind] = useState<ExternalKind>((existing?.kind as ExternalKind | undefined) ?? "investor");
  const [siteIds, setSiteIds] = useState<string[]>(existing?.siteIds ?? []);
  const [taken, setTaken] = useState(false);

  if (personId && !existing) return <NotFoundPage />;

  const roleNames = existing ? effectiveRoles(existing.id).map((r) => r.name).join(", ") : "";
  const emailMissing = !existing && !/^\S+@\S+\.\S+$/.test(email.trim());

  return (
    <FormPage
      title={existing ? fullName(existing) : t("external.new.title")}
      description={existing ? roleNames || t("external.noRole") : t("external.new.description")}
      backTo="/business/external"
      backLabel={t("external.title")}
      submitLabel={existing ? t("external.save") : t("external.send")}
      onSubmit={() => {
        attempt();
        if (existing) {
          setAccountSites(existing.id, siteIds);
          toast.success(t("external.saved"));
          navigate("/business/external");
          return;
        }
        if (emailMissing || firstName.trim() === "") return false;
        const made = inviteExternal({ email, firstName, lastName, company, kind, siteIds });
        if (made === "exists") {
          setTaken(true);
          return false;
        }
        toast.success(t("external.invited", { name: fullName(made) || made.email }));
        navigate("/business/external");
      }}
    >
      {!existing && (
        <FormSection title={t("external.person")}>
          <SelectField
            label={t("external.kind")}
            hint={t("external.kindHint")}
            value={kind}
            onChange={(v) => setKind(EXTERNAL_KINDS.find((k) => k === v) as ExternalKind)}
            options={EXTERNAL_KINDS.map((k) => ({ id: k, label: t(`external.kind.${k}`) }))}
          />
          <TextField label={t("external.firstName")} required value={firstName} onChange={setFirstName} error={tried && firstName.trim() === "" ? t("external.firstNameRequired") : undefined} />
          <TextField label={t("external.lastName")} value={lastName} onChange={setLastName} />
          <TextField label={t("external.company")} value={company} onChange={setCompany} />
          <TextField
            label={t("external.email")}
            required
            type="email"
            value={email}
            onChange={(v) => {
              setEmail(v);
              setTaken(false);
            }}
            error={(tried && emailMissing && t("external.emailRequired")) || (taken && t("external.emailTaken")) || undefined}
          />
        </FormSection>
      )}
      <FormSection title={t("external.access")}>
        <ChipPicker label={t("external.sites")} hint={t("external.sitesHint")} options={sites.map((s) => ({ id: s.id, label: s.name }))} value={siteIds} onChange={setSiteIds} empty={t("external.noSitesYet")} />
      </FormSection>
    </FormPage>
  );
}
