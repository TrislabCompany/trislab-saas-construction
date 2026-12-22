import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";
import { Button, Input, cn } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { defaultReminders, REMINDER_CHOICES, newExpiryId, type Expiry } from "@/lib/expiry";
import { today } from "@/mocks/util";

// The dates that run out on a vehicle, a tool or a person (a registration, a vignette, a work visa): each with its own
// day and its own reminders. A reminder is a number of days before: one tap for the usual ones, or any number a person
// types. The reminders go to the owner (the Notifications module of the framework sends them, in the real app).
export function ExpiryEditor({ value, onChange, kinds, label }: { value: Expiry[]; onChange: (value: Expiry[]) => void; kinds: { id: string; label: string }[]; label: string }) {
  const { t } = useTranslation("common");
  const [custom, setCustom] = useState<Record<string, string>>({});
  const change = (id: string, patch: Partial<Expiry>) => onChange(value.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const toggle = (e: Expiry, days: number) => change(e.id, { remindDays: e.remindDays.includes(days) ? e.remindDays.filter((d) => d !== days) : [...e.remindDays, days].sort((a, b) => b - a) });
  const addCustom = (e: Expiry) => {
    const days = Math.round(Number((custom[e.id] ?? "").replace(",", ".")));
    if (!Number.isFinite(days) || days < 1 || days > 730) return;
    if (!e.remindDays.includes(days)) change(e.id, { remindDays: [...e.remindDays, days].sort((a, b) => b - a) });
    setCustom({ ...custom, [e.id]: "" });
  };
  const unused = kinds.filter((k) => !value.some((e) => e.kind === k.id));

  return (
    <fieldset className="space-y-3">
      <legend className="text-base font-medium">{label}</legend>
      {value.length === 0 && <p className="text-sm text-muted-foreground">{t("expiry.none")}</p>}
      <ul className="space-y-3">
        {value.map((e, index) => (
          <li key={e.id} className="space-y-3 rounded-md border border-border p-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <label className="space-y-1 text-sm font-medium">
                {t("expiry.kind")}
                <NativeSelect value={e.kind} onChange={(ev) => change(e.id, { kind: ev.target.value })} aria-label={t("expiry.kindOf", { n: index + 1 })}>
                  {kinds.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.label}
                    </option>
                  ))}
                </NativeSelect>
              </label>
              <label className="space-y-1 text-sm font-medium">
                {t("expiry.on")}
                <Input type="date" value={e.on} onChange={(ev) => change(e.id, { on: ev.target.value })} aria-label={t("expiry.onOf", { n: index + 1 })} className="h-[var(--control-h)] text-base" />
              </label>
              <Button type="button" variant="ghost" size="icon" className="size-[var(--control-h)]" aria-label={t("expiry.remove", { n: index + 1 })} onClick={() => onChange(value.filter((x) => x.id !== e.id))}>
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
            <div role="group" aria-label={t("expiry.remind", { n: index + 1 })} className="space-y-2">
              <p className="text-sm font-medium">{t("expiry.remindTitle")}</p>
              <div className="flex flex-wrap gap-2">
                {[...new Set([...REMINDER_CHOICES, ...e.remindDays])].sort((a, b) => b - a).map((days) => (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={e.remindDays.includes(days)}
                    onClick={() => toggle(e, days)}
                    className={cn(
                      "min-h-[var(--control-h)] rounded-md border px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      e.remindDays.includes(days) ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card hover:bg-accent",
                    )}
                  >
                    {t("expiry.daysBefore", { count: days })}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  inputMode="numeric"
                  value={custom[e.id] ?? ""}
                  onChange={(ev) => setCustom({ ...custom, [e.id]: ev.target.value })}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter") {
                      ev.preventDefault();
                      addCustom(e);
                    }
                  }}
                  aria-label={t("expiry.customOf", { n: index + 1 })}
                  placeholder={t("expiry.customPlaceholder")}
                  className="h-[var(--control-h)] w-40 text-base"
                />
                <Button type="button" variant="outline" className="min-h-[var(--control-h)]" onClick={() => addCustom(e)}>
                  <Plus aria-hidden="true" />
                  {t("expiry.addReminder")}
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        className="min-h-[var(--control-h)]"
        disabled={unused.length === 0}
        onClick={() => {
          const first = unused[0];
          if (first) onChange([...value, { id: newExpiryId(), kind: first.id, on: today(), remindDays: defaultReminders() }]);
        }}
      >
        <Plus aria-hidden="true" />
        {t("expiry.add")}
      </Button>
    </fieldset>
  );
}
