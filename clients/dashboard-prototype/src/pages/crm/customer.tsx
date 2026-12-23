import { useParams } from "react-router-dom";
import { GLink as Link } from "@/components/gated";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Mail, MapPin, Pencil, Phone } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { Fact } from "@/components/form-kit";
import { DataList, DataRow } from "@/components/list-kit";
import { SiteStatusBadge } from "@/components/site-status-badge";
import { StatusBadge } from "@/components/status-badge";
import { useFormat } from "@/hooks/use-format";
import { useAgreements } from "@/mocks/agreements";
import { useConstruction } from "@/mocks/construction";
import { useCrm } from "@/mocks/crm";
import { invoiceTotal, useFinance } from "@/mocks/finance";
import { latestQuote, quoteExclVat, useDb } from "@/mocks/store";
import { NotFoundPage } from "@/pages/not-found";

// The customer, and what the other modules hold for them. This page composes: each list reads its own module (the
// quotes, the construction sites, the invoices), found by the customer's id, and links to that module's page.
export function CustomerPage() {
  const { t } = useTranslation("crm");
  const { t: tn } = useTranslation();
  const { moneyOf, price, date, canSee } = useFormat();
  const money = moneyOf("crm.customers.finance");
  const { customerId } = useParams();
  const { customers } = useCrm();
  const { projects } = useDb();
  const { sites } = useConstruction();
  const { invoices } = useFinance();
  const { contracts } = useAgreements();
  const customer = customers.find((c) => c.id === customerId);
  if (!customer) return <NotFoundPage />;

  const theirProjects = projects.filter((p) => p.customerId === customer.id);
  const theirSites = sites.filter((s) => s.customer?.id === customer.id);
  const theirInvoices = invoices.filter((i) => i.customer?.id === customer.id);
  const theirContracts = contracts.filter((c) => c.customer.id === customer.id);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <div className="space-y-3">
        <Link to="/crm/customers" className="inline-flex min-h-[var(--control-h)] items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-5" aria-hidden="true" />
          {t("back")}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold leading-tight">{customer.name}</h1>
            <Badge variant="outline">{t(`kind.${customer.kind}`)}</Badge>
          </div>
          <Button asChild variant="outline" className="min-h-[var(--control-h)]">
            <Link to={`/crm/customers/${customer.id}/edit`}>
              <Pencil aria-hidden="true" />
              {tn("action.edit")}
            </Link>
          </Button>
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <Fact label={t("form.address")}>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden="true" />
            {customer.address || "–"}
          </span>
        </Fact>
        <Fact label={t("form.email")}>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="size-4" aria-hidden="true" />
            {customer.email || "–"}
          </span>
        </Fact>
        <Fact label={t("form.phone")}>
          <span className="inline-flex items-center gap-1.5">
            <Phone className="size-4" aria-hidden="true" />
            {customer.phone || "–"}
          </span>
        </Fact>
      </dl>
      {customer.note && <p className="rounded-md bg-surface-4/60 p-3 text-base">{customer.note}</p>}

      <section aria-labelledby="c-projects" className="space-y-2">
        <h2 id="c-projects" className="font-display text-xl font-semibold">
          {t("detail.projects")}
        </h2>
        {theirProjects.length === 0 ? (
          <p className="text-muted-foreground">{t("detail.noProjects")}</p>
        ) : (
          <DataList>
            {theirProjects.map((p) => {
              const q = latestQuote(p);
              return <DataRow key={p.id} to={`/quotes/projects/${p.id}`} title={p.name} badge={<StatusBadge status={p.status} />} aside={q ? price(quoteExclVat(q)) : undefined} />;
            })}
          </DataList>
        )}
        <Button asChild variant="outline" className="min-h-[var(--control-h)]">
          <Link to={`/quotes/projects/new?customer=${customer.id}`}>{t("detail.newProject")}</Link>
        </Button>
      </section>

      <section aria-labelledby="c-sites" className="space-y-2">
        <h2 id="c-sites" className="font-display text-xl font-semibold">
          {t("detail.sites")}
        </h2>
        {theirSites.length === 0 ? (
          <p className="text-muted-foreground">{t("detail.noSites")}</p>
        ) : (
          <DataList>
            {theirSites.map((s) => (
              <DataRow key={s.id} to={`/construction/sites/${s.id}`} title={s.name} badge={<SiteStatusBadge status={s.status} />} meta={`${date(s.startOn)} – ${date(s.endOn)}`} />
            ))}
          </DataList>
        )}
      </section>

      {canSee("crm.customers.finance") && (
      <section aria-labelledby="c-invoices" className="space-y-2">
        <h2 id="c-invoices" className="font-display text-xl font-semibold">
          {t("detail.invoices")}
        </h2>
        {theirInvoices.length === 0 ? (
          <p className="text-muted-foreground">{t("detail.noInvoices")}</p>
        ) : (
          <DataList>
            {theirInvoices.map((i) => (
              <DataRow key={i.id} to={`/finance/invoices/${i.id}`} title={i.number} meta={i.quote.projectName} aside={money(invoiceTotal(i))} />
            ))}
          </DataList>
        )}
      </section>
      )}

      <section aria-labelledby="c-contracts" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="c-contracts" className="font-display text-xl font-semibold">
            {t("contracts.ofCustomer")}
          </h2>
          <Button asChild variant="outline" className="min-h-[var(--control-h)]">
            <Link to={`/crm/contracts/new?customer=${customer.id}`}>{t("contracts.addForCustomer")}</Link>
          </Button>
        </div>
        {theirContracts.length === 0 ? (
          <p className="text-muted-foreground">{t("contracts.noneOfCustomer")}</p>
        ) : (
          <DataList>
            {theirContracts.map((c) => (
              <DataRow key={c.id} to={`/crm/contracts/${c.id}`} title={c.title} badge={<Badge variant={c.status === "signed" ? "success" : "outline"}>{t(`contracts.status.${c.status}`)}</Badge>} meta={t(`contracts.kind.${c.kind}`)} aside={c.amount > 0 ? money(c.amount) : undefined} />
            ))}
          </DataList>
        )}
      </section>
    </div>
  );
}
