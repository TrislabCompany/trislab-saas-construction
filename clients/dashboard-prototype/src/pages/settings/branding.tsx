import { useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button, Input } from "@trislabcompany/framework-ui";
import { getTenantTheme, resetTenantTheme, TENANT_THEME_QUERY_KEY, updateTenantTheme } from "@/api/tenants";
import { ChoiceList } from "@/components/choice-list";
import { ImageInput } from "@/components/file/image-input";
import { FieldError } from "@/components/form-kit";
import { ErrorBand, Field } from "@/components/list";
import { Sign } from "@/components/sign";
import { SettingsSection } from "@/pages/settings/settings-layout";
import { applyTenantTheme, BRAND_FONTS, brandTokens, contrast, CORNERS, isHex, OWN_FONT, type BrandTheme } from "@/lib/tenant-theme";

// The firm's look, for its owner and not for a designer: a name, a logo, one colour, a font and the corners. The
// dashboard's page asks for eighteen colours; here the app works the others out (lib/tenant-theme.ts), so that no choice
// makes a text unreadable. The whole app shows the draft while this page is open, which is the preview.

const MAX_FONT_BYTES = 300 * 1024;
const EXAMPLE = "#005387"; // raw-color-allowed: an example of what to type, not styling
const PAPER = "#ffffff"; // raw-color-allowed: the page the contrast is measured against, not styling

export function BrandingSettings() {
  const { t } = useTranslation("settings");
  const query = useQuery({ queryKey: TENANT_THEME_QUERY_KEY, queryFn: getTenantTheme, refetchOnWindowFocus: false, refetchOnReconnect: false });
  if (query.isError) return <ErrorBand message={query.error.message} />;
  if (!query.data) return <p role="status">{t("branding.loading")}</p>;
  // Saved or reset, the form starts again from what the server keeps.
  return <BrandingForm key={query.dataUpdatedAt} saved={query.data} />;
}

function BrandingForm({ saved }: { saved: BrandTheme }) {
  const { t } = useTranslation("settings");
  const { t: tl } = useTranslation("look");
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(saved);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  useEffect(() => {
    applyTenantTheme(dirty ? { ...draft, isDefault: false } : saved);
    return () => applyTenantTheme(saved);
  }, [draft, dirty, saved]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: TENANT_THEME_QUERY_KEY });
  const save = useMutation({
    mutationFn: (theme: BrandTheme) => updateTenantTheme(theme),
    onSuccess: () => {
      toast.success(t("branding.toastSaved"));
      void refresh();
    },
    onError: (error) => toast.error(t("branding.saveFailed"), { description: error.message }),
  });
  const reset = useMutation({
    mutationFn: resetTenantTheme,
    onSuccess: () => {
      toast.success(t("branding.toastReset"));
      void refresh();
    },
    onError: (error) => toast.error(t("branding.resetFailed"), { description: error.message }),
  });

  const colour = draft.lightPalette.primary;
  const assets = (patch: Partial<BrandTheme["brandAssets"]>) => setDraft((d) => ({ ...d, brandAssets: { ...d.brandAssets, ...patch } }));
  const type = (patch: Partial<BrandTheme["typography"]>) => setDraft((d) => ({ ...d, typography: { ...d.typography, ...patch } }));
  const setColour = (primary: string) =>
    setDraft((d) => ({ ...d, lightPalette: { ...d.lightPalette, primary }, darkPalette: { ...d.darkPalette, primary: isHex(primary) ? brandTokens(primary).dark.fill : d.darkPalette.primary } }));

  return (
    <>
      <p className="max-w-prose text-base">{tl("description")}</p>

      <SettingsSection title={tl("name.title")}>
        <div className="space-y-5">
          <Field id="brand-name" label={t("branding.assets.displayName")} hint={t("branding.assets.displayNameHint")}>
            <Input id="brand-name" value={draft.brandAssets.displayName ?? ""} onChange={(e) => assets({ displayName: e.target.value || null })} maxLength={40} autoComplete="organization" />
          </Field>
          <Field id="logo-upload" label={t("branding.assets.logo")}>
            <ImageInput value={draft.brandAssets.logoUrl ?? ""} onChange={(v) => assets({ logoUrl: v || null, deleteLogo: v.length === 0 })} ownerType="Tenant" shape="square" />
          </Field>
          <Field id="logo-dark-upload" label={t("branding.assets.logoDark")}>
            <ImageInput value={draft.brandAssets.logoDarkUrl ?? ""} onChange={(v) => assets({ logoDarkUrl: v || null, deleteLogoDark: v.length === 0 })} ownerType="Tenant" shape="square" />
          </Field>
        </div>
      </SettingsSection>

      <SettingsSection title={tl("colour.title")} description={tl("colour.hint")}>
        <ColourField value={colour} onChange={setColour} />
        <p className="max-w-prose text-sm text-muted-foreground">{tl("colour.signs")}</p>
      </SettingsSection>

      <SettingsSection title={tl("font.title")}>
        <ChoiceList
          label={tl("font.title")}
          value={BRAND_FONTS.some((f) => f.id === draft.typography.fontFamily) || draft.typography.fontFamily === OWN_FONT ? draft.typography.fontFamily : BRAND_FONTS[0].id}
          onChange={(fontFamily) => type({ fontFamily })}
          options={[
            ...BRAND_FONTS.map((f, i) => ({
              id: f.id,
              label: <span style={{ fontFamily: f.family }}>{i === 0 ? tl("font.default", { name: f.id }) : f.id === "system" ? tl("font.system") : f.id}</span>,
              sample: <span style={{ fontFamily: f.family }}>{tl("font.sample")}</span>,
            })),
            { id: OWN_FONT, label: tl("font.own") },
          ]}
        />
        {draft.typography.fontFamily === OWN_FONT && <FontFile has={Boolean(draft.typography.fontUrl)} onFile={(fontUrl) => type({ fontUrl })} />}
      </SettingsSection>

      <SettingsSection title={tl("corners.title")}>
        <ChoiceList
          row
          label={tl("corners.title")}
          value={CORNERS.find((c) => c.radius === draft.layout.borderRadius)?.id ?? "soft"}
          onChange={(id) => setDraft((d) => ({ ...d, layout: { ...d.layout, borderRadius: CORNERS.find((c) => c.id === id)!.radius } }))}
          options={CORNERS.map((c) => ({ id: c.id, label: tl(`corners.${c.id}`) }))}
        />
      </SettingsSection>

      <SettingsSection title={tl("sample.title")} description={tl("live")}>
        {/* Drawn, not used: the real buttons are Save and Reset below. */}
        <div aria-hidden="true" inert className="flex flex-wrap items-center gap-4">
          <Button tabIndex={-1}>{tl("sample.button")}</Button>
          <Button tabIndex={-1} variant="outline">
            {tl("sample.second")}
          </Button>
          <span className="font-semibold text-[var(--primary-text)] underline underline-offset-4">{tl("sample.link")}</span>
          <span className="inline-flex items-center gap-2 font-semibold">
            <Sign kind="safe" />
            {tl("sample.status")}
          </span>
        </div>
      </SettingsSection>

      <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row">
        <Button type="button" disabled={!dirty || !isHex(colour) || save.isPending} onClick={() => save.mutate(draft)}>
          {save.isPending ? t("branding.saving") : t("branding.save")}
        </Button>
        <Button type="button" variant="outline" disabled={reset.isPending || (saved.isDefault && !dirty)} onClick={() => reset.mutate()}>
          {t("branding.resetToDefaults")}
        </Button>
      </div>
    </>
  );
}

/** The browser's own colour picker, large, and the code for who has it from a designer. Says at once whether it can be read. */
function ColourField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t, i18n } = useTranslation("look");
  const id = useId();
  const valid = isHex(value);
  const adjusted = valid && brandTokens(value).light.text.toLowerCase() !== value.toLowerCase();
  const ratio = valid ? contrast(value, PAPER) : 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1.5">
          <label htmlFor={`${id}-pick`} className="block text-base font-semibold">
            {t("colour.label")}
          </label>
          <input id={`${id}-pick`} type="color" value={valid ? value : EXAMPLE} onChange={(e) => onChange(e.target.value)} className="h-[var(--control-h)] w-40 cursor-pointer rounded-[var(--radius)] border border-input bg-background p-1" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-code`} className="block text-base font-semibold">
            {t("colour.code")}
          </label>
          <Input id={`${id}-code`} value={value} onChange={(e) => onChange(e.target.value.trim())} spellCheck={false} autoComplete="off" autoCapitalize="off" maxLength={7} aria-invalid={!valid} aria-describedby={`${id}-note`} className="w-40" />
        </div>
      </div>
      <div id={`${id}-note`} role="status">
        {!valid ? (
          <FieldError>{t("colour.invalid", { example: EXAMPLE })}</FieldError>
        ) : (
          <p className="flex items-start gap-2 text-base">
            <Sign kind={adjusted ? "watch" : "safe"} className="mt-0.5" />
            {adjusted ? t("colour.adjusted") : t("colour.fine", { ratio: ratio.toLocaleString(i18n.language, { maximumFractionDigits: 1 }) })}
          </p>
        )}
      </div>
    </div>
  );
}

function FontFile({ has, onFile }: { has: boolean; onFile: (url: string) => void }) {
  const { t } = useTranslation("look");
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<"wrongType" | "tooLarge" | null>(null);
  const read = async (file: File) => {
    // The first four bytes of a WOFF2 file are "wOF2": a name can lie.
    if ((await file.slice(0, 4).text()) !== "wOF2") return setError("wrongType");
    if (file.size > MAX_FONT_BYTES) return setError("tooLarge");
    setError(null);
    const reader = new FileReader();
    reader.onload = () => onFile(String(reader.result).replace(/^data:[^;]*/, "data:font/woff2"));
    reader.readAsDataURL(file);
  };
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">{t("font.uploadHint")}</p>
      <input
        ref={input}
        type="file"
        accept=".woff2,font/woff2"
        aria-label={t("font.upload")}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void read(file);
        }}
      />
      <Button type="button" variant="outline" onClick={() => input.current?.click()}>
        {t("font.upload")}
      </Button>
      <div role="status">
        {error ? (
          <FieldError>{t(`font.${error}`)}</FieldError>
        ) : (
          has && (
            <p className="flex items-center gap-2 text-base">
              <Sign kind="safe" />
              {t("font.uploaded")}
            </p>
          )
        )}
      </div>
    </div>
  );
}
