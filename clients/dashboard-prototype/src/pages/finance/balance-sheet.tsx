import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Plus, Scale, Trash2 } from "lucide-react";
import { Button, Input } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { FieldError } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { NumberInput } from "@/components/number-input";
import { useFormat } from "@/hooks/use-format";
import { balanceSheet, deleteBalanceLine, saveBalanceLine, useFinance, type BalanceGroup, type BalanceLine, type Side } from "@/mocks/finance";

const GROUPS: Record<Side, BalanceGroup[]> = { assets: ["fixed", "current"], liabilities: ["payables", "loans"] };

// A light balance sheet of the firm on one page: what it has (assets, aktiva) and what it owes plus its own capital
// (liabilities and equity, pasiva), which are always equal. Lines are typed here; what customers still owe is taken from
// the unpaid invoices. It is an overview for the owner, not the books.
export function BalanceSheetPage() {
  const { t } = useTranslation("finance");
  const { moneyOf } = useFormat();
  const money = moneyOf("finance.balance-sheet.amounts");
  const finance = useFinance();
  const sheet = balanceSheet(finance);
  const [draft, setDraft] = useState<{ side: Side; group: BalanceGroup; name: string; amount: number }>({ side: "assets", group: "current", name: "", amount: 0 });
  const [tried, setTried] = useState(false);

  // A line the product knows is named in the language on screen; a line a person typed keeps their words.
  const nameOf = (l: BalanceLine) => (l.key ? t(`line.${l.key}`) : l.name);
  const column = (side: Side, lines: BalanceLine[], extra?: { label: string; amount: number }[]) => (
    <section aria-labelledby={`sheet-${side}`} className="space-y-3">
      <h2 id={`sheet-${side}`} className="font-display text-2xl font-semibold">
        {t(`sheet.${side}`)}
      </h2>
      {GROUPS[side].map((group) => (
        <div key={group} className="space-y-1">
          <h3 className="text-sm font-medium text-muted-foreground">{t(`group.${group}`)}</h3>
          <ul className="zebra divide-y divide-border">
            {lines
              .filter((l) => l.group === group)
              .map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-end gap-x-2 py-1">
                  <span className="min-w-0 flex-[1_1_7rem] text-base">{nameOf(l)}</span>
                  <div className="w-32 shrink-0">
                    <NumberInput value={l.amount} label={t("sheet.amountOf", { name: nameOf(l) })} onCommit={(amount) => saveBalanceLine({ ...l, amount })} />
                  </div>
                  <Button variant="ghost" size="icon" className="size-[var(--control-h)]" aria-label={t("sheet.remove", { name: nameOf(l) })} onClick={() => deleteBalanceLine(l.id)}>
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              ))}
            {group === "current" && side === "assets" && (
              <li className="flex flex-wrap items-center justify-end gap-x-2 py-2">
                <span className="min-w-0 flex-[1_1_7rem] text-base">{t("sheet.receivables")}</span>
                <span className="w-32 shrink-0 text-right tabular-nums">{money(sheet.owed)}</span>
                <span className="size-[var(--control-h)] shrink-0" aria-hidden="true" />
              </li>
            )}
          </ul>
        </div>
      ))}
      {extra?.map((e) => (
        <p key={e.label} className="flex flex-wrap justify-between gap-x-4 border-t border-border pt-2 text-base">
          <span>{e.label}</span>
          <span className="tabular-nums">{money(e.amount)}</span>
        </p>
      ))}
    </section>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Scale} title={t("sheet.title")} description={t("sheet.description")} />
      <div className="grid gap-8 lg:grid-cols-2">
        {column("assets", sheet.assets)}
        {column("liabilities", sheet.liabilities, [{ label: t("sheet.equity"), amount: sheet.equity }])}
      </div>
      <div className="grid gap-8 border-t-2 border-foreground pt-3 lg:grid-cols-2">
        <p className="flex flex-wrap justify-between gap-x-4 font-display text-xl font-semibold sm:text-2xl">
          <span>{t("sheet.assetsTotal")}</span>
          <span className="tabular-nums">{money(sheet.assetsTotal)}</span>
        </p>
        <p className="flex flex-wrap justify-between gap-x-4 font-display text-xl font-semibold sm:text-2xl">
          <span>{t("sheet.liabilitiesTotal")}</span>
          <span className="tabular-nums">{money(sheet.liabilitiesTotal + sheet.equity)}</span>
        </p>
      </div>

      <form
        noValidate
        className="max-w-2xl space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          setTried(true);
          if (draft.name.trim() === "") return;
          saveBalanceLine({ ...draft, name: draft.name.trim() });
          toast.success(t("sheet.added"));
          setDraft({ ...draft, name: "", amount: 0 });
          setTried(false);
        }}
      >
        <h2 className="font-display text-xl font-semibold">{t("sheet.addTitle")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-medium">
            {t("sheet.side")}
            <NativeSelect value={draft.side} onChange={(e) => setDraft({ ...draft, side: e.target.value as Side, group: GROUPS[e.target.value as Side][0]! })}>
              <option value="assets">{t("sheet.assets")}</option>
              <option value="liabilities">{t("sheet.liabilities")}</option>
            </NativeSelect>
          </label>
          <label className="space-y-1 text-sm font-medium">
            {t("sheet.group")}
            <NativeSelect value={draft.group} onChange={(e) => setDraft({ ...draft, group: e.target.value as BalanceGroup })}>
              {GROUPS[draft.side].map((g) => (
                <option key={g} value={g}>
                  {t(`group.${g}`)}
                </option>
              ))}
            </NativeSelect>
          </label>
          <label className="space-y-1 text-sm font-medium">
            {t("sheet.name")}
            <Input value={draft.name} aria-invalid={tried && draft.name.trim() === ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="h-[var(--control-h)] text-base" />
          </label>
          <div className="space-y-1">
            <p className="text-sm font-medium">{t("sheet.amount")}</p>
            <NumberInput value={draft.amount} label={t("sheet.amount")} onCommit={(amount) => setDraft((d) => ({ ...d, amount }))} className="text-left" />
          </div>
        </div>
        {tried && draft.name.trim() === "" && <FieldError>{t("sheet.nameRequired")}</FieldError>}
        <Button type="submit" className="min-h-[var(--control-h)] w-full sm:w-auto">
          <Plus aria-hidden="true" />
          {t("sheet.add")}
        </Button>
      </form>
    </div>
  );
}
