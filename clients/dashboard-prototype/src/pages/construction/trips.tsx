import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Plus, Route, Trash2 } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { ChipPicker, FieldError, FormPage, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState, ListToolbar } from "@/components/list-kit";
import { NumberInput } from "@/components/number-input";
import { useFormat } from "@/hooks/use-format";
import { Crumbs } from "@/components/form-kit";
import { useSiteTrail } from "@/components/site-trail";
import { driveMinutes, kmToAddress } from "@/lib/geo";
import { listAssetRefs, useAssets } from "@/mocks/assets";
import { useConstruction } from "@/mocks/construction";
import { listWorkerRefs, useHrm } from "@/mocks/hrm";
import { useMerchants, warehouseOf } from "@/mocks/merchants";
import { orderById, useOrders } from "@/mocks/orders";
import { KM_RATE, TRIP_STATUSES, deleteTrip, saveTrip, tripById, tripCost, useTrips, type TripStatus, type TripStop } from "@/mocks/trips";
import { today } from "@/mocks/util";
import { currentAccount, fullName } from "@/prototype/access";
import { NotFoundPage } from "@/pages/not-found";

export function TripStatusBadge({ status }: { status: TripStatus }) {
  const { t } = useTranslation("procurement");
  return <Badge variant={status === "done" ? "success" : "brand"}>{t(`trips.status.${status}`)}</Badge>;
}

// The trip orders (potni nalogi) of the sites: who went where for a site, in which vehicle, how far, and what for. A
// typical trip: two workers take the van to a dealer's warehouse for material the site is short of.
export function TripsPage() {
  const { t } = useTranslation("procurement");
  const { t: tk } = useTranslation("construction");
  const { date, number } = useFormat();
  const [params, setParams] = useSearchParams();
  const { trips } = useTrips();
  const { sites } = useConstruction();
  const site = params.get("site") ?? "all";
  const { trail, query: siteQuery } = useSiteTrail("trips");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | TripStatus>("all");

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return trips
      .filter((x) => (site === "all" || x.site.id === site) && (filter === "all" || x.status === filter))
      .filter((x) => needle === "" || `${x.number} ${x.purpose} ${x.stop?.merchantName ?? ""} ${x.workers.map((w) => w.name).join(" ")}`.toLowerCase().includes(needle))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [trips, site, filter, query]);

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to={site === "all" ? "/construction/trips/new" : `/construction/trips/new?site=${site}`}>
        <Plus aria-hidden="true" />
        {t("trips.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      {trail && <Crumbs items={trail} />}
      <EntityPageHeader icon={Route} title={t("trips.title")} description={t("trips.description")}>
        {add}
      </EntityPageHeader>
      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("trips.search.label"), placeholder: t("trips.search.placeholder") }}
        filter={{ value: filter, onChange: (v) => setFilter(v as "all" | TripStatus), label: t("trips.filter"), options: [{ id: "all", label: t("orders.filter.all") }, ...TRIP_STATUSES.map((s) => ({ id: s, label: t(`trips.status.${s}`) }))] }}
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
      {trips.length === 0 ? (
        <EmptyState title={t("trips.empty.title")} hint={t("trips.empty.hint")} action={add} />
      ) : visible.length === 0 ? (
        <EmptyState title={tk("sites.noResults.title")} hint={tk("sites.noResults.hint")} />
      ) : (
        <DataList>
          {visible.map((x) => (
            <DataRow
              key={x.id}
              to={`/construction/trips/${x.id}${siteQuery}`}
              title={`${x.number} · ${x.purpose}`}
              badge={<TripStatusBadge status={x.status} />}
              meta={[date(x.date), x.site.name, x.stop?.merchantName].filter(Boolean).join(" · ")}
              body={<span className="text-sm text-muted-foreground">{[x.workers.map((w) => w.name).join(", "), x.vehicle?.name, t("trips.km", { km: number(x.km) })].filter(Boolean).join(" · ")}</span>}
            />
          ))}
        </DataList>
      )}
    </div>
  );
}

export function TripFormPage() {
  const { t } = useTranslation("procurement");
  const { t: tk } = useTranslation("construction");
  const { t: tc } = useTranslation("common");
  const { number, money } = useFormat();
  const { tripId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const trips = useTrips();
  const { sites } = useConstruction();
  const { orders } = useOrders();
  const merchantState = useMerchants();
  useHrm();
  useAssets();
  const people = listWorkerRefs(["employee", "student"]);
  const vehicles = listAssetRefs();
  const existing = tripById(trips, tripId);
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({
    siteId: existing?.site.id ?? params.get("site") ?? sites.find((s) => s.status === "inProgress")?.id ?? sites[0]?.id ?? "",
    purpose: existing?.purpose ?? "",
    orderId: existing?.orderId ?? params.get("order") ?? "",
    merchantId: existing?.stop?.merchantId ?? "",
    warehouseId: existing?.stop?.warehouseId ?? "",
    workerIds: existing?.workers.map((w) => w.id) ?? [],
    vehicleId: existing?.vehicle?.id ?? "",
    date: existing?.date ?? today(),
    departAt: existing?.departAt ?? "07:00",
    returnAt: existing?.returnAt ?? "09:00",
    km: existing?.km ?? 0,
    kmTouched: existing !== undefined,
    otherCost: existing?.otherCost ?? 0,
    status: existing?.status ?? ("planned" as TripStatus),
    note: existing?.note ?? "",
  });
  const { trail, list } = useSiteTrail("trips", existing ? t("trips.form.titleEdit", { number: existing.number }) : t("trips.form.titleNew"));
  if (tripId && !existing) return <NotFoundPage />;

  const site = sites.find((s) => s.id === form.siteId);
  const merchant = merchantState.merchants.find((m) => m.id === form.merchantId);
  const warehouse = merchant ? warehouseOf(merchantState, merchant.id, form.warehouseId) : undefined;
  // The distance from the warehouse to the site, told from where each is; the trip there and back is twice that.
  const kmToSite = warehouse && site ? kmToAddress(warehouse, site.address) : null;
  const km = form.kmTouched || kmToSite === null ? form.km : Math.round(kmToSite * 2 * 10) / 10;
  const siteOrders = orders.filter((o) => o.site.id === form.siteId && (o.status !== "done" || o.id === form.orderId));
  const missing = { purpose: form.purpose.trim() === "", workers: form.workerIds.length === 0 };

  const pickOrder = (orderId: string) => {
    const order = orderById({ orders }, orderId);
    setForm({
      ...form,
      orderId,
      purpose: form.purpose.trim() === "" && order ? t("trips.form.fetch", { title: order.title }) : form.purpose,
      merchantId: order?.merchant?.id ?? form.merchantId,
      warehouseId: order?.merchant && order.merchant.id !== form.merchantId ? "" : form.warehouseId,
    });
  };

  return (
    <FormPage
      title={existing ? t("trips.form.titleEdit", { number: existing.number }) : t("trips.form.titleNew")}
      description={t("trips.form.hint")}
      backTo={list}
      backLabel={t("trips.title")}
      trail={trail}
      submitLabel={t("trips.form.save")}
      extra={
        existing && (
          <Button
            type="button"
            variant="outline"
            className="min-h-[var(--control-h)] text-destructive"
            onClick={() => {
              deleteTrip(existing.id);
              toast(t("trips.form.deleted"));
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
        if (missing.purpose || missing.workers || !site) return false;
        const order = orders.find((o) => o.id === form.orderId);
        const stop: TripStop | null = merchant && warehouse ? { merchantId: merchant.id, merchantName: merchant.name, warehouseId: warehouse.id, warehouseName: warehouse.name, address: warehouse.address, kmToSite } : null;
        saveTrip({
          id: existing?.id,
          site: { id: site.id, name: site.name, address: site.address },
          purpose: form.purpose.trim(),
          orderId: order?.id ?? null,
          orderNumber: order?.number ?? null,
          stop,
          workers: people.filter((p) => form.workerIds.includes(p.id)),
          vehicle: vehicles.find((v) => v.id === form.vehicleId) ?? null,
          date: form.date,
          departAt: form.departAt,
          returnAt: form.returnAt,
          km,
          otherCost: form.otherCost,
          status: form.status,
          note: form.note.trim(),
          createdBy: existing?.createdBy ?? fullName(currentAccount()),
        });
        toast.success(t("trips.form.saved"));
        void navigate(`/construction/trips?site=${site.id}`);
      }}
    >
      <SelectField label={tk("filter.site")} required value={form.siteId} onChange={(siteId) => setForm({ ...form, siteId, orderId: "" })} options={sites.map((s) => ({ id: s.id, label: s.name }))} />
      <SelectField label={t("trips.form.order")} hint={t("trips.form.orderHint")} value={form.orderId} onChange={pickOrder} options={siteOrders.map((o) => ({ id: o.id, label: `${o.number}, ${o.title}` }))} placeholder={t("trips.form.noOrder")} />
      <TextField label={t("trips.form.purpose")} required value={form.purpose} onChange={(purpose) => setForm({ ...form, purpose })} error={tried && missing.purpose && tc("form.required")} autoFocus />

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label={t("trips.form.merchant")} value={form.merchantId} onChange={(merchantId) => setForm({ ...form, merchantId, warehouseId: merchantState.merchants.find((m) => m.id === merchantId)?.warehouses[0]?.id ?? "" })} options={merchantState.merchants.map((m) => ({ id: m.id, label: m.name }))} placeholder={t("trips.form.noMerchant")} />
        {merchant && <SelectField label={t("trips.form.warehouse")} value={form.warehouseId} onChange={(warehouseId) => setForm({ ...form, warehouseId })} options={merchant.warehouses.map((w) => ({ id: w.id, label: w.name }))} />}
      </div>
      {warehouse && (
        <p className="text-base text-muted-foreground" aria-live="polite">
          {kmToSite === null ? t("trips.form.distanceUnknown", { address: warehouse.address }) : t("trips.form.distance", { address: warehouse.address, km: number(kmToSite), minutes: driveMinutes(kmToSite) })}
        </p>
      )}

      <ChipPicker label={t("trips.form.workers")} hint={t("trips.form.workersHint")} options={people.map((p) => ({ id: p.id, label: p.name }))} value={form.workerIds} onChange={(workerIds) => setForm({ ...form, workerIds })} />
      {tried && missing.workers && <FieldError>{t("trips.form.workersRequired")}</FieldError>}
      <SelectField label={t("trips.form.vehicle")} value={form.vehicleId} onChange={(vehicleId) => setForm({ ...form, vehicleId })} options={vehicles.map((v) => ({ id: v.id, label: v.name }))} placeholder={t("trips.form.noVehicle")} />

      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label={t("trips.form.date")} type="date" value={form.date} onChange={(date) => setForm({ ...form, date })} />
        <TextField label={t("trips.form.departAt")} type="time" value={form.departAt} onChange={(departAt) => setForm({ ...form, departAt })} />
        <TextField label={t("trips.form.returnAt")} type="time" value={form.returnAt} onChange={(returnAt) => setForm({ ...form, returnAt })} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <p className="text-sm font-medium">{t("trips.form.km")}</p>
          <NumberInput value={km} label={t("trips.form.km")} onCommit={(value) => setForm({ ...form, km: value, kmTouched: true })} className="text-left" />
          <p className="text-sm text-muted-foreground">{t("trips.form.kmHint")}</p>
        </div>
        <SelectField label={t("trips.form.status")} value={form.status} onChange={(status) => setForm({ ...form, status: status as TripStatus })} options={TRIP_STATUSES.map((s) => ({ id: s, label: t(`trips.status.${s}`) }))} />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("trips.form.otherCost")}</p>
        <NumberInput value={form.otherCost} label={t("trips.form.otherCost")} onCommit={(otherCost) => setForm({ ...form, otherCost })} className="text-left sm:max-w-56" />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {t("trips.form.cost", { cost: money(tripCost({ km, otherCost: form.otherCost })), rate: money(KM_RATE) })}
        </p>
      </div>
      <TextAreaField label={t("trips.form.note")} value={form.note} onChange={(note) => setForm({ ...form, note })} />
    </FormPage>
  );
}
