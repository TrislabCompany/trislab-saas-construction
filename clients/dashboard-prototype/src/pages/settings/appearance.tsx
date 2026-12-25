import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Input } from "@trislabcompany/framework-ui";
import { ChoiceList } from "@/components/choice-list";
import { InstallApp } from "@/components/install-app";
import { useTheme, type ThemeMode } from "@/components/theme/theme-context";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_PAGE_SIZES, PAGE_SIZE_LIMITS, setPageSizes, usePageSizes } from "@/lib/page-size";
import { setReading, TEXT_SIZES, useReading, type Contrast, type TextSize } from "@/lib/reading";
import { SettingsSection } from "@/pages/settings/settings-layout";

// How this person reads the app. What helps a worker outdoors or with poor sight comes first (text size, contrast);
// the density, the motion and the rows per page are for who sits at a desk. The colour and the font are the firm's
// (Branding), not the person's.
export function AppearanceSettings() {
  const { t } = useTranslation("settings");
  const { t: tc } = useTranslation("common");
  const { mode, setMode, density, setDensity, reducedMotion, setReducedMotion } = useTheme();
  const reading = useReading();
  const sizes = usePageSizes();

  return (
    <>
      <SettingsSection title={tc("reading.title")} description={tc("reading.description")}>
        <div className="space-y-6">
          <ChoiceList
            row
            label={tc("reading.text")}
            value={reading.text}
            onChange={(text) => setReading({ text: text as TextSize })}
            options={TEXT_SIZES.map((size) => ({ id: size, label: tc(`reading.text.${size}`) }))}
          />
          <ChoiceList
            row
            label={tc("reading.contrast")}
            value={reading.contrast}
            onChange={(contrast) => setReading({ contrast: contrast as Contrast })}
            options={(["system", "normal", "high"] as const).map((c) => ({ id: c, label: tc(`reading.contrast.${c}`) }))}
          />
          <ChoiceList
            row
            label={t("appearance.theme.title")}
            value={mode}
            onChange={(next) => setMode(next as ThemeMode)}
            options={(["system", "light", "dark"] as const).map((m) => ({ id: m, label: t(`appearance.theme.${m}`) }))}
          />
        </div>
      </SettingsSection>

      <SettingsSection title={t("appearance.density.title")}>
        <SwitchRow label={t("appearance.density.ariaLabel")} hint={t("appearance.density.toggle")} checked={density === "compact"} onChange={(on) => setDensity(on ? "compact" : "comfortable")} />
        <SwitchRow label={t("appearance.motion.ariaLabel")} hint={t("appearance.motion.toggle")} checked={reducedMotion} onChange={setReducedMotion} />
      </SettingsSection>

      <SettingsSection title={tc("pager.setting.title")} description={tc("pager.setting.description")}>
        <div className="flex flex-wrap gap-6">
          <SizeField label={tc("pager.setting.desktop")} value={sizes.desktop} onCommit={(desktop) => setPageSizes({ desktop })} />
          <SizeField label={tc("pager.setting.phone")} value={sizes.phone} onCommit={(phone) => setPageSizes({ phone })} />
        </div>
        <p className="text-sm text-muted-foreground">{tc("pager.setting.hint")}</p>
        <Button variant="outline" onClick={() => setPageSizes({ desktop: DEFAULT_PAGE_SIZES.desktop, phone: DEFAULT_PAGE_SIZES.phone })}>
          {tc("pager.setting.reset")}
        </Button>
      </SettingsSection>

      <SettingsSection title={tc("pwa.title")}>
        <InstallApp />
      </SettingsSection>
    </>
  );
}

function SwitchRow({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-base font-semibold">{label}</p>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

function SizeField({ label, value, onCommit }: { label: string; value: number; onCommit: (n: number) => void }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text === null) return;
    const n = Number.parseInt(text, 10);
    if (Number.isFinite(n)) onCommit(n);
    setText(null);
  };
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-base font-semibold">
        {label}
      </label>
      <Input id={id} type="number" inputMode="numeric" min={PAGE_SIZE_LIMITS.min} max={PAGE_SIZE_LIMITS.max} value={text ?? String(value)} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} className="w-32" />
    </div>
  );
}
