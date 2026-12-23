import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ClipboardList, Plus, Trash2 } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { FilesPanel } from "@/components/files-panel";
import { FormPage, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { LineRows } from "@/components/line-rows";
import { EntityPageHeader } from "@/components/list";
import { ChoiceBar, DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { useFormat } from "@/hooks/use-format";
import { Crumbs } from "@/components/form-kit";
import { useSiteTrail } from "@/components/site-trail";
import { useConstruction } from "@/mocks/construction";
import { useFiles, filesAt } from "@/mocks/files";
import { listMerchantRefs, useMerchants } from "@/mocks/merchants";
import { ORDER_STATUSES, deleteOrder, orderById, saveOrder, setOrderStatus, useOrders, type OrderLine, type OrderStatus } from "@/mocks/orders";
import { newId } from "@/mocks/util";
import { currentAccount, fullName } from "@/prototype/access";
import { NotFoundPage } from "@/pages/not-found";

type Filter = "all" | OrderStatus;

// The orders (naročila) of the sites: what a site has to have delivered, from which dealer, by when, and how far it has got
// (open, in progress, done). Photos and delivery notes are attached to the order itself.
export function OrdersPage() {
  const { t } = useTranslation("procurement");
  const { t: tk } = useTranslation("construction");
  const { date, number } = useFormat();
  const [params, setParams] = useSearchParams();
  const { orders } = useOrders();
  const { sites } = useConstruction();
  const files = useFiles();
  const site = params.get("site") ?? "all";
  const { trail, query: siteQuery } = useSiteTrail("orders");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return orders
      .filter((o) => (site === "all" || o.site.id === site) && (filter === "all" || o.status === filter))
      .filter((o) => needle === "" || `${o.number} ${o.title} ${o.merchant?.name ?? ""} ${o.lines.map((l) => l.description).join(" ")}`.toLowerCase().includes(needle))
      .sort((a, b) => b.createdOn.localeCompare(a.createdOn) || b.number.localeCompare(a.number));
  }, [orders, site, filter, query]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={site === "all" ? "/construction/orders/new" : `/construction/orders/new?site=${site}`}>
        <Plus aria-hidden="true" />
        {t("orders.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      {trail && <Crumbs items={trail} />}
      <EntityPageHeader icon={ClipboardList} title={t("orders.title")} description={t("orders.description")}>
        {add}
      </EntityPageHeader>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("orders.search.label"), placeholder: t("orders.search.placeholder") }}
        filter={{ value: filter, onChange: (v) => setFilter(v as Filter), label: t("orders.filter"), options: [{ id: "all", label: t("orders.filter.all") }, ...ORDER_STATUSES.map((s) => ({ id: s, label: t(`orders.status.${s}`) }))] }}
      >
        <NativeSelect aria-label={tk("filter.site")} value={site} onChange={(e) => (e.target.value === "all" ? setParams({}) : setParams({ site: e.target.value }))} className="w-full sm:w-auto sm:max-w-72">
          <option value="all">{tk("filter.allSites")}</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </ListToolbar>
      {orders.length === 0 ? (
        <EmptyState title={t("orders.empty.title")} hint={t("orders.empty.hint")} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={tk("sites.noResults.title")} hint={tk("sites.noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((o) => {
            const docs = filesAt(files, "order", o.id).length;
            return (
              <DataRow
                key={o.id}
                to={`/construction/orders/${o.id}${siteQuery}`}
                title={`${o.number} · ${o.title}`}
                badge={<OrderStatusBadge status={o.status} />}
                meta={[o.site.name, o.merchant?.name, o.neededOn ? t("orders.neededOn", { date: date(o.neededOn) }) : null].filter(Boolean).join(" · ")}
                body={
                  <span className="text-sm text-muted-foreground">
                    {o.lines.map((l) => `${l.description}: ${number(l.quantity)} ${l.unit}`).join(", ")}
                    {docs > 0 && `, ${t("orders.documents", { count: docs })}`}
                  </span>
                }
                marked={o.status === "open" && o.neededOn !== null && o.neededOn <= new Date().toISOString().slice(0, 10)}
              />
            );
          })}
        </DataList>
      )}
    </div>
  );
}

const blankLine = (): OrderLine => ({ id: newId("ol"), description: "", quantity: 1, unit: "kos" });

export function OrderFormPage() {
  const { t } = useTranslation("procurement");
  const { t: tk } = useTranslation("construction");
  const { t: tc } = useTranslation("common");
  const { orderId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const who = fullName(currentAccount());
  const orders = useOrders();
  const { sites } = useConstruction();
  useMerchants();
  const merchants = listMerchantRefs();
  const existing = orderById(orders, orderId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    siteId: existing?.site.id ?? params.get("site") ?? sites.find((s) => s.status === "inProgress")?.id ?? sites[0]?.id ?? "",
    title: existing?.title ?? "",
    merchantId: existing?.merchant?.id ?? "",
    neededOn: existing?.neededOn ?? "",
    status: existing?.status ?? ("open" as OrderStatus),
    note: existing?.note ?? "",
    lines: existing?.lines ?? [blankLine()],
  });
  const { trail, list } = useSiteTrail("orders", existing ? t("orders.form.titleEdit", { number: existing.number }) : t("orders.form.titleNew"));
  if (orderId && !existing) return <NotFoundPage />;
  const missing = { title: form.title.trim() === "", lines: form.lines.every((l) => l.description.trim() === "") };

  return (
    <>
      <FormPage
        title={existing ? t("orders.form.titleEdit", { number: existing.number }) : t("orders.form.titleNew")}
        description={t("orders.form.hint")}
        backTo={list}
        backLabel={t("orders.title")}
        trail={trail}
        submitLabel={t("orders.form.save")}
        extra={
          existing && (
            <Button
              type="button"
              variant="outline"
              className="min-h-[var(--control-h)] text-destructive"
              onClick={() => {
                deleteOrder(existing.id);
                toast(t("orders.form.deleted"));
                void navigate(list);
              }}
            >
              <Trash2 aria-hidden="true" />
              {tc("action.delete")}
            </Button>
          )
        }
        onSubmit={() => {
          attempt();
          const site = sites.find((s) => s.id === form.siteId);
          if (missing.title || missing.lines || !site) return false;
          const merchant = merchants.find((m) => m.id === form.merchantId) ?? null;
          saveOrder({
            id: existing?.id,
            site: { id: site.id, name: site.name, address: site.address },
            title: form.title.trim(),
            lines: form.lines.filter((l) => l.description.trim() !== ""),
            merchant,
            status: form.status,
            neededOn: form.neededOn === "" ? null : form.neededOn,
            note: form.note.trim(),
            createdBy: existing?.createdBy ?? who,
          });
          toast.success(t("orders.form.saved"));
          void navigate(`/construction/orders?site=${site.id}`);
        }}
      >
        <SelectField label={tk("filter.site")} required value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId })} options={sites.map((s) => ({ id: s.id, label: s.name }))} />
        <TextField label={t("orders.form.name")} required value={form.title} onChange={(title) => setForm({ ...form, title })} error={tried && missing.title && tc("form.required")} autoFocus />

        <LineRows title={t("orders.form.lines")} lines={form.lines} onChange={(lines) => setForm((f) => ({ ...f, lines }))} error={tried && missing.lines && tk("deliveries.form.linesRequired")} />

        <SelectField label={t("orders.form.merchant")} value={form.merchantId} onChange={(merchantId) => setForm({ ...form, merchantId })} options={merchants.map((m) => ({ id: m.id, label: m.name }))} placeholder={t("orders.form.noMerchant")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={t("orders.form.neededOn")} type="date" value={form.neededOn} onChange={(neededOn) => setForm({ ...form, neededOn })} />
          {/* An order that exists changes its state with the buttons below, at once; asking for it twice would confuse. */}
          {!existing && <SelectField label={t("orders.form.status")} value={form.status} onChange={(status) => setForm({ ...form, status: status as OrderStatus })} options={ORDER_STATUSES.map((s) => ({ id: s, label: t(`orders.status.${s}`) }))} />}
        </div>
        <TextAreaField label={t("orders.form.note")} value={form.note} onChange={(note) => setForm({ ...form, note })} />
      </FormPage>

      {existing ? (
        <div className="mt-8 w-full max-w-2xl space-y-6">
          <ChoiceBar
            label={t("orders.form.status")}
            value={existing.status}
            onChange={(id) => {
              const status = id as OrderStatus;
              setOrderStatus(existing.id, status);
              setForm({ ...form, status });
              toast(t("orders.statusChanged", { status: t(`orders.status.${status}`) }));
            }}
            options={ORDER_STATUSES.map((s) => ({ id: s, label: t(`orders.status.${s}`) }))}
          />
          <FilesPanel level="order" refId={existing.id} refLabel={existing.number} kinds={["deliveryNote", "photo", "other"]} who={who} photo />
        </div>
      ) : (
        <p className="mt-6 w-full max-w-2xl text-base text-muted-foreground">{t("orders.form.saveFirst")}</p>
      )}
    </>
  );
}
