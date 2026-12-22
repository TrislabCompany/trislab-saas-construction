import { useId } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { ParseKeys } from "i18next";
import { RotateCcw, SlidersHorizontal, ToggleLeft } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { Panel } from "@/components/charts";
import { NativeSelect } from "@/components/controls";
import { NumberInput } from "@/components/number-input";
import { Switch } from "@/components/ui/switch";
import { EntityPageHeader } from "@/components/list";
import {
  SCHEMA,
  changedIn,
  featureOff,
  resetModule,
  setSetting,
  useSettings,
  valueOf,
  type ChoiceField,
  type Field,
  type NumberField,
  type SettingsModule,
} from "@/mocks/settings";

// The setup of one module. Both the page and the menu are drawn from `mocks/settings.ts`: a module's list there is its
// setup, so a feature that gains a setting gains its row here without a new page.

// The keys are built from the list (`field.<module>.<key>.title`); the catalogs have every one, and `check:i18n` checks that
// both languages have the same.
const key = (text: string) => text as ParseKeys<"setup">;

const moduleName = (module: SettingsModule) => (module === "overview" ? ("nav.overview" as const) : (`nav.section.${module}` as const));

function Control({ module, field, title }: { module: SettingsModule; field: Field; title: string }) {
  const { t } = useTranslation("setup");
  const state = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const id = useId();
  const value = valueOf(state, module, field.key);
  // The menu reads the setup when the page changes; a new location with the same address makes it read it now.
  const change = (next: boolean | number | string) => {
    setSetting(module, field.key, next);
    void navigate(location.pathname, { replace: true });
  };

  if (field.kind === "switch") {
    return (
      <>
        <span className="text-sm font-medium text-muted-foreground" aria-hidden="true">
          {value ? t("on") : t("off")}
        </span>
        <Switch id={id} checked={value === true} onCheckedChange={change} aria-label={title} />
      </>
    );
  }
  if (field.kind === "number") {
    const f: NumberField = field;
    return (
      <>
        <div className="w-24">
          <NumberInput value={Number(value)} label={title} min={f.min} onCommit={(n) => change(Math.min(f.max, Math.round(n)))} />
        </div>
        {f.unit && <span className="text-base text-muted-foreground">{f.unit === "percent" ? t("unit.percent") : t(`unit.${f.unit}`, { count: Number(value) })}</span>}
      </>
    );
  }
  const f: ChoiceField = field;
  const numeric = f.options.every((o) => /^\d+$/.test(o));
  return (
    <div className="w-44">
      <NativeSelect id={id} value={String(value)} aria-label={title} onChange={(e) => change(e.target.value)}>
        {f.options.map((o) => (
          <option key={o} value={o}>
            {numeric ? `${o} ${t("unit.days", { count: Number(o) })}` : t(key(`option.${f.key}.${o}`))}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}

export function SetupPage({ module }: { module: SettingsModule }) {
  const { t } = useTranslation("setup");
  const { t: tc } = useTranslation("common");
  const state = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const name = tc(moduleName(module));
  const changed = changedIn(state, module);
  const groups = (["features", "behaviour"] as const).map((group) => ({ group, fields: SCHEMA[module].filter((f) => f.group === group) })).filter((g) => g.fields.length > 0);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <EntityPageHeader icon={SlidersHorizontal} title={t("title", { module: name })} description={t("description")} />

      {groups.map(({ group, fields }) => (
        <Panel key={group} id={`setup-${group}`} title={t(group === "features" ? "group.features" : "group.behaviour")}>
          <p className="-mt-2 text-sm text-muted-foreground">{t(group === "features" ? "group.features.hint" : "group.behaviour.hint")}</p>
          <ul className="zebra -mx-4 divide-y divide-border border-y border-border px-4">
            {fields.map((field) => {
              const title = t(key(`field.${module}.${field.key}.title`));
              return (
                <RowFor key={field.key} module={module} field={field} title={title} hint={t(key(`field.${module}.${field.key}.hint`))} />
              );
            })}
          </ul>
        </Panel>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base text-muted-foreground" aria-live="polite">
          {changed > 0 ? t("changed", { count: changed }) : t("unchanged")}
        </p>
        <Button
          variant="outline"
          className="min-h-[var(--control-h)]"
          disabled={changed === 0}
          onClick={() => {
            resetModule(module);
            void navigate(location.pathname, { replace: true });
            toast.success(t("reset.done", { module: name }));
          }}
        >
          <RotateCcw aria-hidden="true" />
          {t("reset")}
        </Button>
      </div>
    </div>
  );
}

// One row: what the setting is and what it does, and its control at the end.
function RowFor({ module, field, title, hint }: { module: SettingsModule; field: Field; title: string; hint: string }) {
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0 flex-1">
        <p className="text-base font-semibold leading-snug">{title}</p>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Control module={module} field={field} title={title} />
      </div>
    </li>
  );
}

/** What a page shows when its module's setup turned it off: which setting did it, and the way to it. */
export function FeatureOffPage() {
  const { t } = useTranslation("setup");
  const { t: tc } = useTranslation("common");
  const state = useSettings();
  const { pathname } = useLocation();
  const off = featureOff(state, pathname);
  if (!off) return null;
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 py-10">
      <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-muted-foreground" aria-hidden="true">
        <ToggleLeft className="size-6" aria-hidden={true} />
      </span>
      <h1 className="font-display text-3xl font-semibold leading-tight">{t("off.title", { feature: t(key(`field.${off.module}.${off.key}.title`)) })}</h1>
      <p className="text-base text-muted-foreground">{t("off.hint", { module: tc(moduleName(off.module)) })}</p>
      <Button asChild className="min-h-[var(--control-h)]">
        <Link to={`/${off.module}/settings`}>{t("off.action")}</Link>
      </Button>
    </div>
  );
}
