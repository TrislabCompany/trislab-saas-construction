import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FileSignature, Plus, Send, SquarePen, Trash2 } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { ExpiryLine } from "@/components/expiry-line";
import { FilesPanel } from "@/components/files-panel";
import { FormPage, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { CONTRACT_KINDS, contractById, deleteContract, saveContract, setContractStatus, useAgreements, type ContractKind, type ContractStatus } from "@/mocks/agreements";
import { listCustomerRefs, useCrm } from "@/mocks/crm";
import { settingNow } from "@/mocks/settings";
import { NotFoundPage } from "@/pages/not-found";

const STATUSES: ("all" | ContractStatus)[] = ["all", "draft", "sent", "signed"];

// The contracts with customers: for works, a supply, a subcontract, or a framework for a longer time. A contract has a
// status (a draft, sent to the customer, signed), the day it ends, and its documents; the page of a customer lists theirs.
export function ContractsPage() {
  const { t } = useTranslation("crm");
  const { moneyOf, date } = useFormat();
  const money = moneyOf("crm.contracts.amounts");
  const { contracts } = useAgreements();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | ContractStatus>("all");
  const shown = contracts.filter((c) => (status === "all" || c.status === status) && `${c.title} ${c.customer.name} ${c.projectName}`.toLowerCase().includes(query.trim().toLowerCase()));

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/crm/contracts/new">
        <Plus aria-hidden="true" />
        {t("contracts.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={FileSignature} title={t("contracts.title")} description={<span aria-live="polite">{t("contracts.count", { count: shown.length })}</span>}>
        {add}
      </EntityPageHeader>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("contracts.search"), placeholder: t("contracts.searchPlaceholder") }}
        filter={{ value: status, onChange: (v) => setStatus(v as "all" | ContractStatus), label: t("contracts.statusFilter"), options: STATUSES.map((s) => ({ id: s, label: t(`contracts.status.${s}`) })) }}
      />
      {contracts.length === 0 ? (
        <EmptyState title={t("contracts.empty.title")} hint={t("contracts.empty.hint")} action={add} />
      ) : shown.length === 0 ? (
        <EmptyState title={t("contracts.noResults.title")} hint={t("contracts.noResults.hint")} />
      ) : (
        <DataList>
          {shown.map((c) => (
            <DataRow
              key={c.id}
              to={`/crm/contracts/${c.id}`}
              title={c.title}
              badge={
                <>
                  <Badge variant="outline">{t(`contracts.kind.${c.kind}`)}</Badge>
                  <Badge variant={c.status === "signed" ? "success" : c.status === "sent" ? "info" : "outline"}>{t(`contracts.status.${c.status}`)}</Badge>
                </>
              }
              meta={`${c.customer.name}${c.validTo ? ` · ${t("contracts.validTo", { date: date(c.validTo) })}` : ""}`}
              aside={c.amount > 0 ? money(c.amount) : undefined}
            />
          ))}
        </DataList>
      )}
    </div>
  );
}

export function ContractFormPage() {
  const { t } = useTranslation("crm");
  const { t: tc } = useTranslation("common");
  const { moneyOf } = useFormat();
  const money = moneyOf("crm.contracts.amounts");
  const navigate = useNavigate();
  const { contractId } = useParams();
  const [params] = useSearchParams();
  const state = useAgreements();
  useCrm();
  const existing = contractById(state, contractId);
  const customers = listCustomerRefs();
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    title: existing?.title ?? "",
    kind: existing?.kind ?? (String(settingNow("crm", "contractKind")) as ContractKind),
    customerId: existing?.customer.id ?? params.get("customer") ?? "",
    projectName: existing?.projectName ?? "",
    amount: existing ? String(existing.amount) : "",
    validTo: existing?.validTo ?? "",
    note: existing?.note ?? "",
  });
  if (contractId && !existing) return <NotFoundPage />;
  const amount = form.amount.trim() === "" ? 0 : Number(form.amount.trim().replace(",", "."));
  const badAmount = !(amount >= 0);
  const missing = form.title.trim() === "" || form.customerId === "";

  const persist = () => {
    const customer = customers.find((c) => c.id === form.customerId) ?? existing?.customer;
    if (!customer) return null;
    return saveContract({ id: existing?.id, title: form.title.trim(), kind: form.kind, customer, projectName: form.projectName.trim(), amount, validTo: form.validTo || null, note: form.note.trim() });
  };
  const move = (status: ContractStatus, done: string) => {
    attempt();
    if (missing || badAmount) return;
    const id = persist();
    if (!id) return;
    setContractStatus(id, status);
    toast.success(done);
    void navigate("/crm/contracts");
  };

  return (
    <FormPage
      title={existing ? t("contracts.form.titleEdit") : t("contracts.form.titleNew")}
      description={t("contracts.form.hint")}
      backTo="/crm/contracts"
      backLabel={t("contracts.title")}
      submitLabel={t("contracts.form.save")}
      extra={
        existing && (
          <>
            {existing.status === "draft" && (
              <Button type="button" variant="outline" className="min-h-[var(--control-h)] flex-1 sm:flex-none" onClick={() => move("sent", t("contracts.sent", { name: existing.customer.name }))}>
                <Send aria-hidden="true" />
                {t("contracts.send")}
              </Button>
            )}
            {existing.status !== "signed" && (
              <Button type="button" variant="outline" className="min-h-[var(--control-h)] flex-1 sm:flex-none" onClick={() => move("signed", t("contracts.signed"))}>
                <SquarePen aria-hidden="true" />
                {t("contracts.sign")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="min-h-[var(--control-h)] flex-1 sm:flex-none"
              onClick={() => {
                deleteContract(existing.id);
                toast(t("contracts.deleted"));
                void navigate("/crm/contracts");
              }}
            >
              <Trash2 aria-hidden="true" />
              {t("contracts.delete")}
            </Button>
          </>
        )
      }
      onSubmit={() => {
        attempt();
        if (missing || badAmount) return false;
        persist();
        toast.success(t("contracts.form.saved"));
        void navigate("/crm/contracts");
      }}
    >
      <TextField label={t("contracts.form.name")} required value={form.title} onChange={(title) => setForm({ ...form, title })} error={tried && form.title.trim() === "" && tc("form.required")} autoFocus />
      <SelectField label={t("contracts.form.customer")} required value={form.customerId} onChange={(customerId) => setForm({ ...form, customerId })} options={customers.map((c) => ({ id: c.id, label: c.name }))} placeholder={t("contracts.form.chooseCustomer")} error={tried && form.customerId === "" && tc("form.required")} />
      <SelectField label={t("contracts.form.kind")} value={form.kind} onChange={(kind) => setForm({ ...form, kind: kind as ContractKind })} options={CONTRACT_KINDS.map((k) => ({ id: k, label: t(`contracts.kind.${k}`) }))} />
      <TextField label={t("contracts.form.project")} hint={t("contracts.form.projectHint")} value={form.projectName} onChange={(projectName) => setForm({ ...form, projectName })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("contracts.form.amount")} hint={t("contracts.form.amountHint")} inputMode="decimal" value={form.amount} onChange={(amount) => setForm({ ...form, amount })} error={tried && badAmount && tc("form.required")} />
        <TextField label={t("contracts.form.validTo")} type="date" value={form.validTo} onChange={(validTo) => setForm({ ...form, validTo })} />
      </div>
      <TextAreaField label={t("contracts.form.note")} value={form.note} onChange={(note) => setForm({ ...form, note })} />
      {existing && (
        <>
          <p className="text-base text-muted-foreground">{existing.amount > 0 ? `${t("contracts.form.amount")}: ${money(existing.amount)}` : t("contracts.noAmount")}</p>
          {existing.validTo && existing.status === "signed" && <ExpiryLine expiry={{ id: existing.id, kind: "contract", on: existing.validTo, remindDays: [30] }} name={t("contracts.endsLabel")} />}
          <FilesPanel level="contract" refId={existing.id} refLabel={existing.title} kinds={["contract", "other"]} who="Office" />
        </>
      )}
    </FormPage>
  );
}
