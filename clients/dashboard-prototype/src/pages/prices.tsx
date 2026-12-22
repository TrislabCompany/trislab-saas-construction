import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, BookOpenText, Check, Download, FileUp, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button, Input, cn } from "@trislabcompany/framework-ui";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { NativeSelect } from "@/components/controls";
import { NumberInput } from "@/components/number-input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EntityPageHeader, Field } from "@/components/list";
import { useFormat } from "@/hooks/use-format";
import {
  PRICE_CATEGORIES,
  acknowledgePriceChanges,
  deletePrice,
  importPrices,
  savePrice,
  useDb,
  type PriceCategory,
  type PriceItem,
} from "@/mocks/store";

type Filter = "all" | PriceCategory;
const UNITS = ["m²", "m", "m³", "kos", "h", "pavšal"];

export function PricesPage() {
  const { t } = useTranslation("prices");
  const { money } = useFormat();
  const { prices } = useDb();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<"name" | "price">("name");
  const [editing, setEditing] = useState<PriceItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<PriceItem | null>(null);

  const changed = prices.filter((p) => p.previous !== null);
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return prices
      .filter((p) => (filter === "all" || p.category === filter) && (needle === "" || p.name.toLowerCase().includes(needle)))
      .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.unitPrice - a.unitPrice));
  }, [prices, query, filter, sort]);

  const exportCsv = () => {
    const rows = ["name;unit;unit price;category", ...prices.map((p) => `${p.name};${p.unit};${p.unitPrice};${p.category}`)];
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "price-list.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success(t("toast.exported", { count: prices.length }));
  };

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={BookOpenText} title={t("title")} description={<span aria-live="polite">{t("count", { count: visible.length })}</span>}>
        <Button size="lg" className="min-h-11 flex-1 sm:flex-none" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          {t("add")}
        </Button>
      </EntityPageHeader>

      {changed.length > 0 && (
        <div className="mark-stroke flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm py-3 pl-4 pr-3">
          <p className="min-w-0 flex-1 basis-64 text-base font-medium">{t("changed.message", { count: changed.length })}</p>
          <Button
            variant="outline"
            className="min-h-11 bg-background"
            onClick={() => {
              acknowledgePriceChanges();
              toast(t("changed.done"));
            }}
          >
            <Check aria-hidden="true" />
            {t("changed.seen")}
          </Button>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-64 max-w-xl flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t("search.label")} placeholder={t("search.placeholder")} className="h-12 pl-10 text-base" />
          </div>
          <NativeSelect aria-label={t("sort.label")} value={sort} onChange={(e) => setSort(e.target.value as "name" | "price")} className="w-auto">
            <option value="name">{t("sort.name")}</option>
            <option value="price">{t("sort.price")}</option>
          </NativeSelect>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => toast.success(t("toast.imported", { count: importPrices() }))}
          >
            <FileUp aria-hidden="true" />
            {t("import")}
          </Button>
          <Button variant="outline" className="min-h-11" onClick={exportCsv}>
            <Download aria-hidden="true" />
            {t("export")}
          </Button>
        </div>
        <div role="group" aria-label={t("filter.label")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {(["all", ...PRICE_CATEGORIES] as Filter[]).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "min-h-11 shrink-0 rounded-md border px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                filter === value ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card text-foreground hover:bg-accent",
              )}
            >
              {value === "all" ? t("filter.all") : t(`category.${value}`)}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-md border border-dashed border-border-strong px-6 py-12 text-center">
          <h2 className="font-display text-2xl font-semibold">{t("empty.title")}</h2>
          <p className="mt-1 text-muted-foreground">{t("empty.hint")}</p>
          <Button
            variant="outline"
            className="mt-4 min-h-11"
            onClick={() => {
              setQuery("");
              setFilter("all");
            }}
          >
            {t("empty.clear")}
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {visible.map((item) => (
            <li key={item.id} className={cn("flex items-center gap-3 px-1 py-3 lg:px-3", item.previous !== null && "mark-stroke")}>
              <div className="min-w-0 flex-1">
                <p className="text-base font-medium leading-snug">{item.name}</p>
                <p className="text-sm text-muted-foreground">
                  {t(`category.${item.category}`)} · {item.unit}
                </p>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <p className="font-display text-xl font-semibold">{money(item.unitPrice)}</p>
                {item.previous !== null && (
                  <p className="flex items-center justify-end gap-1 text-sm font-medium">
                    {item.unitPrice > item.previous ? <ArrowUp className="size-4" aria-hidden="true" /> : <ArrowDown className="size-4" aria-hidden="true" />}
                    {t("changed.was", { price: money(item.previous) })}
                  </p>
                )}
              </div>
              <div className="flex shrink-0">
                <Button variant="ghost" size="icon" className="size-11" aria-label={t("edit", { name: item.name })} onClick={() => setEditing(item)}>
                  <Pencil aria-hidden="true" />
                </Button>
                <Button variant="ghost" size="icon" className="size-11" aria-label={t("delete.action", { name: item.name })} onClick={() => setDeleting(item)}>
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <PriceDialog key={editing === null ? "closed" : editing === "new" ? "new" : editing.id} item={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t("delete.title", { name: deleting?.name ?? "" })}
        description={t("delete.hint")}
        confirmLabel={t("delete.confirm")}
        onConfirm={() => {
          if (deleting) {
            deletePrice(deleting.id);
            toast(t("toast.deleted", { name: deleting.name }));
          }
        }}
      />
    </div>
  );
}

function PriceDialog({ item, onClose }: { item: PriceItem | "new" | null; onClose: () => void }) {
  const { t } = useTranslation("prices");
  const uid = useId();
  const existing = item !== null && item !== "new" ? item : null;
  const [form, setForm] = useState({
    name: existing?.name ?? "",
    unit: existing?.unit ?? "m²",
    unitPrice: existing?.unitPrice ?? 0,
    category: existing?.category ?? ("general" as PriceCategory),
  });
  const [tried, setTried] = useState(false);
  const bad = { name: form.name.trim() === "", price: form.unitPrice <= 0 };

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setTried(true);
            if (bad.name || bad.price) return;
            savePrice({ ...form, name: form.name.trim(), id: existing?.id });
            toast.success(existing ? t("toast.saved", { name: form.name.trim() }) : t("toast.added", { name: form.name.trim() }));
            onClose();
          }}
        >
          <DialogHeader>
            <DialogTitle>{existing ? t("dialog.edit") : t("dialog.add")}</DialogTitle>
            <DialogDescription>{t("dialog.hint")}</DialogDescription>
          </DialogHeader>
          <Field id={`${uid}-n`} label={t("dialog.name")} required>
            <Input id={`${uid}-n`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={tried && bad.name} className="h-11 text-base" autoFocus />
            {tried && bad.name && <p className="text-sm font-medium text-destructive">{t("dialog.required")}</p>}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id={`${uid}-c`} label={t("dialog.category")}>
              <NativeSelect id={`${uid}-c`} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as PriceCategory })}>
                {PRICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t(`category.${c}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field id={`${uid}-u`} label={t("dialog.unit")}>
              <NativeSelect id={`${uid}-u`} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                {UNITS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <Field id={`${uid}-p`} label={t("dialog.price")} required hint={t("dialog.priceHint")}>
            <NumberInput value={form.unitPrice} label={t("dialog.price")} onCommit={(unitPrice) => setForm((f) => ({ ...f, unitPrice }))} className="text-left" />
            {tried && bad.price && <p className="text-sm font-medium text-destructive">{t("dialog.priceRequired")}</p>}
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" className="min-h-11" onClick={onClose}>
              {t("dialog.cancel")}
            </Button>
            <Button type="submit" className="min-h-11">
              {t("dialog.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
