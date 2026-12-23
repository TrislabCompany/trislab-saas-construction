import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { MapPin, Plus, Store, Trash2 } from "lucide-react";
import { Badge, Button, Input } from "@trislabcompany/framework-ui";
import { ChatTabs } from "@/components/chat-tabs";
import { FilesPanel } from "@/components/files-panel";
import { FormPage, FormSection, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { NumberInput } from "@/components/number-input";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";
import { useFormat } from "@/hooks/use-format";
import { driveMinutes, kmToAddress, locate } from "@/lib/geo";
import { ensureMerchantChat } from "@/mocks/chat";
import { useConstruction } from "@/mocks/construction";
import { deleteMerchant, merchantById, newWarehouse, saveMerchant, useMerchants, type Warehouse } from "@/mocks/merchants";
import { currentAccount, fullName } from "@/prototype/access";
import { NotFoundPage } from "@/pages/not-found";

// The contracted dealers (pogodbeni trgovci) the firm buys from: the contract with each, its warehouses (where each one is, so
// the way to a site can be told), its files and the conversation with its contact. A dealer is a page of its own.
export function MerchantsPage() {
  const { t } = useTranslation("procurement");
  const { t: tk } = useTranslation("construction");
  const { merchants } = useMerchants();
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return merchants.filter((m) => needle === "" || `${m.name} ${m.contact} ${m.goods} ${m.warehouses.map((w) => w.address).join(" ")}`.toLowerCase().includes(needle));
  }, [merchants, query]);
  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/crm/merchants/new">
        <Plus aria-hidden="true" />
        {t("merchants.new")}
      </Link>
    </Button>
  );
  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Store} title={t("merchants.title")} description={t("merchants.description")}>
        {add}
      </EntityPageHeader>
      <ListToolbar search={{ value: query, onChange: setQuery, label: t("merchants.search.label"), placeholder: t("merchants.search.placeholder") }} />
      {merchants.length === 0 ? (
        <EmptyState title={t("merchants.empty.title")} hint={t("merchants.empty.hint")} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={tk("sites.noResults.title")} hint={tk("sites.noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((m) => (
            <DataRow
              key={m.id}
              to={`/crm/merchants/${m.id}`}
              title={m.name}
              badge={<Badge variant="outline">{m.contractNo}</Badge>}
              meta={`${m.contact} · ${m.phone}`}
              body={<span className="text-sm text-muted-foreground">{m.goods}</span>}
              aside={<span className="text-sm font-medium">{t("merchants.warehouseCount", { count: m.warehouses.length })}</span>}
            />
          ))}
        </DataList>
      )}
    </div>
  );
}

export function MerchantFormPage() {
  const { t } = useTranslation("procurement");
  const { t: tc } = useTranslation("common");
  const { number } = useFormat();
  const { merchantId } = useParams();
  const navigate = useNavigate();
  const state = useMerchants();
  const { sites } = useConstruction();
  const existing = merchantById(state, merchantId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    contact: existing?.contact ?? "",
    phone: existing?.phone ?? "",
    email: existing?.email ?? "",
    address: existing?.address ?? "",
    contractNo: existing?.contractNo ?? "",
    discountPercent: existing?.discountPercent ?? 0,
    paymentDays: existing?.paymentDays ?? 30,
    goods: existing?.goods ?? "",
    warehouses: existing?.warehouses ?? ([newWarehouse()] as Warehouse[]),
  });
  useEffect(() => {
    if (existing) ensureMerchantChat(existing);
  }, [existing]);
  const activeSites = sites.filter((s) => s.status !== "closed");
  // For every site still being built, the nearest warehouse of this dealer and how far it is.
  const distances = activeSites.map((s) => {
    const options = form.warehouses.map((w) => ({ w, km: w.lat !== 0 ? kmToAddress(w, s.address) : null })).filter((o): o is { w: Warehouse; km: number } => o.km !== null);
    options.sort((a, b) => a.km - b.km);
    return { site: s, best: options[0] ?? null };
  });
  const pagedDistances = usePaged(distances, merchantId ?? "new");
  if (merchantId && !existing) return <NotFoundPage />;
  const missing = { name: form.name.trim() === "", contract: form.contractNo.trim() === "" };
  const setWarehouse = (id: string, change: Partial<Warehouse>) =>
    setForm({
      ...form,
      warehouses: form.warehouses.map((w) => {
        if (w.id !== id) return w;
        const next = { ...w, ...change };
        // Where a warehouse is follows its address: the town it names (src/lib/geo.ts); unknown towns have no place yet.
        const place = change.address !== undefined ? locate(next.address) : null;
        return place ? { ...next, lat: place.lat, lng: place.lng } : change.address !== undefined ? { ...next, lat: 0, lng: 0 } : next;
      }),
    });

  return (
    <>
      <FormPage
        title={existing ? existing.name : t("merchants.form.titleNew")}
        description={t("merchants.form.hint")}
        backTo="/crm/merchants"
        backLabel={t("merchants.title")}
        submitLabel={t("merchants.form.save")}
        extra={
          existing && (
            <Button
              type="button"
              variant="outline"
              className="min-h-[var(--control-h)] text-destructive"
              onClick={() => {
                deleteMerchant(existing.id);
                toast(t("merchants.form.deleted"));
                void navigate("/crm/merchants");
              }}
            >
              <Trash2 aria-hidden="true" />
              {tc("action.delete")}
            </Button>
          )
        }
        onSubmit={() => {
          attempt();
          if (missing.name || missing.contract) return false;
          const id = saveMerchant({ id: existing?.id, ...form, name: form.name.trim(), contractNo: form.contractNo.trim(), warehouses: form.warehouses.filter((w) => w.name.trim() !== "" || w.address.trim() !== "") });
          toast.success(t("merchants.form.saved"));
          void navigate(`/crm/merchants/${id}`);
        }}
      >
        <TextField label={t("merchants.form.name")} required value={form.name} onChange={(name) => setForm({ ...form, name })} error={tried && missing.name && tc("form.required")} autoFocus={!existing} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t("merchants.form.contact")} value={form.contact} onChange={(contact) => setForm({ ...form, contact })} />
          <TextField label={t("merchants.form.phone")} inputMode="tel" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
          <TextField label={t("merchants.form.email")} type="email" inputMode="email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
          <TextField label={t("merchants.form.address")} value={form.address} onChange={(address) => setForm({ ...form, address })} />
        </div>

        <FormSection title={t("merchants.form.contract")}>
          <TextField label={t("merchants.form.contractNo")} required value={form.contractNo} onChange={(contractNo) => setForm({ ...form, contractNo })} error={tried && missing.contract && tc("form.required")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm font-medium">{t("merchants.form.discount")}</p>
              <NumberInput value={form.discountPercent} label={t("merchants.form.discount")} onCommit={(discountPercent) => setForm({ ...form, discountPercent })} className="text-left" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">{t("merchants.form.paymentDays")}</p>
              <NumberInput value={form.paymentDays} label={t("merchants.form.paymentDays")} onCommit={(paymentDays) => setForm({ ...form, paymentDays })} className="text-left" />
            </div>
          </div>
          <TextAreaField label={t("merchants.form.goods")} value={form.goods} onChange={(goods) => setForm({ ...form, goods })} />
        </FormSection>

        <FormSection title={t("merchants.form.warehouses")}>
          <p className="text-sm text-muted-foreground">{t("merchants.form.warehousesHint")}</p>
          <ul className="space-y-3">
            {form.warehouses.map((w, index) => (
              <li key={w.id} className="grid items-end gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                <label className="space-y-1 text-sm font-medium">
                  <span className="sr-only">{t("merchants.form.warehouseName", { n: index + 1 })}</span>
                  <Input value={w.name} placeholder={t("merchants.form.warehouseName", { n: index + 1 })} onChange={(e) => setWarehouse(w.id, { name: e.target.value })} className="h-[var(--control-h)] text-base" />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  <span className="sr-only">{t("merchants.form.warehouseAddress", { n: index + 1 })}</span>
                  <Input value={w.address} placeholder={t("merchants.form.warehouseAddress", { n: index + 1 })} onChange={(e) => setWarehouse(w.id, { address: e.target.value })} className="h-[var(--control-h)] text-base" />
                </label>
                <Button type="button" variant="ghost" size="icon" className="size-[var(--control-h)]" aria-label={t("merchants.form.removeWarehouse", { n: index + 1 })} disabled={form.warehouses.length === 1} onClick={() => setForm({ ...form, warehouses: form.warehouses.filter((x) => x.id !== w.id) })}>
                  <Trash2 aria-hidden="true" />
                </Button>
                <p className="text-sm text-muted-foreground sm:col-span-3" aria-live="polite">
                  <MapPin className="mr-1 inline size-4" aria-hidden="true" />
                  {w.lat !== 0 ? t("merchants.form.located") : w.address.trim() === "" ? t("merchants.form.noAddress") : t("merchants.form.notLocated")}
                </p>
              </li>
            ))}
          </ul>
          <Button type="button" variant="outline" className="min-h-[var(--control-h)]" onClick={() => setForm({ ...form, warehouses: [...form.warehouses, newWarehouse()] })}>
            <Plus aria-hidden="true" />
            {t("merchants.form.addWarehouse")}
          </Button>
        </FormSection>
      </FormPage>

      {existing && (
        <div className="mx-auto mt-8 w-full max-w-4xl space-y-8">
          <section aria-labelledby="m-distance" className="space-y-2 rounded-md border border-border bg-card p-4">
            <h2 id="m-distance" className="font-display text-xl font-semibold">
              {t("merchants.distance.title")}
            </h2>
            <p className="text-sm text-muted-foreground">{t("merchants.distance.hint")}</p>
            {distances.length === 0 ? (
              <p className="text-base text-muted-foreground">{t("merchants.distance.none")}</p>
            ) : (
              <>
                <ul className="zebra divide-y divide-border">
                  {pagedDistances.rows.map(({ site, best }) => (
                    <li key={site.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="min-w-0">
                        <span className="block text-base font-medium">{site.name}</span>
                        <span className="block text-sm text-muted-foreground">{site.address}</span>
                      </span>
                      <span className="text-right text-base tabular-nums">
                        {best ? t("merchants.distance.row", { warehouse: best.w.name, km: number(best.km), minutes: driveMinutes(best.km) }) : t("merchants.distance.unknown")}
                      </span>
                    </li>
                  ))}
                </ul>
                <Pager {...pagedDistances.pager} />
              </>
            )}
          </section>
          <FilesPanel level="merchant" refId={existing.id} refLabel={existing.name} kinds={["contract", "other", "certificate"]} who={fullName(currentAccount())} />
          <section aria-labelledby="m-chat" className="space-y-3">
            <h2 id="m-chat" className="font-display text-xl font-semibold">
              {t("merchants.chat")}
            </h2>
            <ChatTabs scope={existing.id} />
          </section>
        </div>
      )}
    </>
  );
}
