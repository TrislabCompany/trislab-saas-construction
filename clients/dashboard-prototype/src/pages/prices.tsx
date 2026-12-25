import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, BookOpenText, Check, Download, FileUp, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataList, DataRow, EmptyState, ListToolbar, RowAction } from "@/components/list-kit";
import { NativeSelect } from "@/components/controls";
import { EntityPageHeader } from "@/components/list";
import { useFormat } from "@/hooks/use-format";
import {
  PRICE_CATEGORIES,
  acknowledgePriceChanges,
  deletePrice,
  importPrices,
  useDb,
  type PriceCategory,
  type PriceItem,
} from "@/mocks/store";

type Filter = "all" | PriceCategory;

export function PricesPage() {
  const { t } = useTranslation("prices");
  const { money } = useFormat();
  const { prices } = useDb();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<"name" | "price">("name");
  const navigate = useNavigate();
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
        <Button asChild className="min-h-[var(--control-h)] flex-1 sm:flex-none">
          <Link to="/quotes/prices/new">
            <Plus aria-hidden="true" />
            {t("add")}
          </Link>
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

      <ListToolbar
        search={{ value: query, onChange: setQuery, label: t("search.label"), placeholder: t("search.placeholder") }}
        filter={{
          value: filter,
          onChange: (value) => setFilter(value as Filter),
          label: t("filter.label"),
          options: (["all", ...PRICE_CATEGORIES] as Filter[]).map((value) => ({ id: value, label: value === "all" ? t("filter.all") : t(`category.${value}`) })),
        }}
      >
        <NativeSelect aria-label={t("sort.label")} value={sort} onChange={(e) => setSort(e.target.value as "name" | "price")} className="w-auto">
          <option value="name">{t("sort.name")}</option>
          <option value="price">{t("sort.price")}</option>
        </NativeSelect>
        <Button variant="outline" className="min-h-[var(--control-h)]" onClick={() => toast.success(t("toast.imported", { count: importPrices() }))}>
          <FileUp aria-hidden="true" />
          {t("import")}
        </Button>
        <Button variant="outline" className="min-h-[var(--control-h)]" onClick={exportCsv}>
          <Download aria-hidden="true" />
          {t("export")}
        </Button>
      </ListToolbar>

      {visible.length === 0 ? (
        <EmptyState
          title={t("empty.title")}
          hint={t("empty.hint")}
          action={
            <Button
              variant="outline"
              className="min-h-[var(--control-h)]"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              {t("empty.clear")}
            </Button>
          }
        />
      ) : (
        <DataList>
          {visible.map((item) => (
            <DataRow
              key={item.id}
              title={item.name}
              meta={
                <>
                  {t(`category.${item.category}`)} · {item.unit}
                </>
              }
              marked={item.previous !== null}
              aside={
                <>
                  <p className="font-display text-xl font-semibold">{money(item.unitPrice)}</p>
                  {item.previous !== null && (
                    <p className="flex items-center justify-end gap-1 text-sm font-medium">
                      {item.unitPrice > item.previous ? <ArrowUp className="size-4" aria-hidden="true" /> : <ArrowDown className="size-4" aria-hidden="true" />}
                      {t("changed.was", { price: money(item.previous) })}
                    </p>
                  )}
                </>
              }
              actions={
                <>
                  <RowAction label={t("edit", { name: item.name })} onClick={() => void navigate(`/quotes/prices/${item.id}`)}>
                    <Pencil aria-hidden="true" />
                  </RowAction>
                  <RowAction label={t("delete.action", { name: item.name })} onClick={() => setDeleting(item)}>
                    <Trash2 aria-hidden="true" />
                  </RowAction>
                </>
              }
            />
          ))}
        </DataList>
      )}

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

