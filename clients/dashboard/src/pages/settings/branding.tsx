import { useEffect, useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button, Input } from "@trislabcompany/framework-ui";
import { getTenantTheme, resetTenantTheme, TENANT_THEME_QUERY_KEY, updateTenantTheme } from "@/api/tenants";
import { ChoiceList } from "@/components/choice-list";
import { ImageInput } from "@/components/file/image-input";
import { ErrorBand, Field } from "@/components/list";
import { ApiRequestError } from "@/lib/api-client";
import { Sign } from "@/components/sign";
import { SettingsSection } from "@/pages/settings/settings-layout";
import { applyTenantTheme, BRAND_FONTS, brandTokens, contrast, CORNERS, isHex, type BrandTheme } from "@/lib/tenant-theme";

// The firm's look, for its owner and not for a designer: a name, a logo, one colour, a font and the corners. The
// dashboard's page asks for eighteen colours; here the app works the others out (lib/tenant-theme.ts), so that no choice
// makes a text unreadable. The whole app shows the draft while this page is open, which is the preview.

const PRODUCT_COLOUR = "#005387"; // raw-color-allowed: --tenant-primary of styles/theme.css, sent to the server, not styling
const EXAMPLE = PRODUCT_COLOUR;
const PAPER = "#ffffff"; // raw-color-allowed: the page the contrast is measured against, not styling

export function BrandingSettings() {
  const { t } = useTranslation("settings");
  const query = useQuery({ queryKey: TENANT_THEME_QUERY_KEY, queryFn: getTenantTheme, refetchOnWindowFocus: false, refetchOnReconnect: false });
  if (query.isError) return <ErrorBand message={reason(query.error)} />;
  if (!query.data) return <p role="status">{t("branding.loading")}</p>;
  // Saved or reset, the form starts again from what the server keeps.
  return <BrandingForm key={query.dataUpdatedAt} saved={query.data} />;
}

/** What the server said went wrong, else the error's own message. */
const reason = (error: Error) => (error instanceof ApiRequestError ? (error.problem?.detail ?? error.message) : error.message);

/** A firm on the default look sees the product's own colour, font and corners (styles/theme.css). The API's defaults are
 *  the framework's, so saving them along with a new name or logo would repaint the app. */
function withProductLook(theme: BrandTheme): BrandTheme {
  return {
    ...theme,
    lightPalette: { ...theme.lightPalette, primary: PRODUCT_COLOUR },
    darkPalette: { ...theme.darkPalette, primary: brandTokens(PRODUCT_COLOUR).dark.fill },
    typography: { ...theme.typography, fontFamily: BRAND_FONTS[0].id },
    layout: { ...theme.layout, borderRadius: "8px" },
  };
}

function BrandingForm({ saved }: { saved: BrandTheme }) {
  const { t } = useTranslation("settings");
  const { t: tl } = useTranslation("look");
  const queryClient = useQueryClient();
  const [base] = useState(() => (saved.isDefault ? withProductLook(saved) : saved));
  const [draft, setDraft] = useState(base);
  const dirty = JSON.stringify(draft) !== JSON.stringify(base);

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
    onError: (error) => toast.error(t("branding.saveFailed"), { description: reason(error) }),
  });
  const reset = useMutation({
    mutationFn: resetTenantTheme,
    onSuccess: () => {
      toast.success(t("branding.toastReset"));
      void refresh();
    },
    onError: (error) => toast.error(t("branding.resetFailed"), { description: reason(error) }),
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
          value={BRAND_FONTS.some((f) => f.id === draft.typography.fontFamily) ? draft.typography.fontFamily : BRAND_FONTS[0].id}
          onChange={(fontFamily) => type({ fontFamily })}
          options={BRAND_FONTS.map((f, i) => ({
            id: f.id,
            label: <span style={{ fontFamily: f.family }}>{i === 0 ? tl("font.default", { name: f.id }) : f.id === "system" ? tl("font.system") : f.id}</span>,
            sample: <span style={{ fontFamily: f.family }}>{tl("font.sample")}</span>,
          }))}
        />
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
          <p className="flex items-start gap-2 text-base text-destructive">
            <Sign kind="stop" className="mt-0.5" />
            {t("colour.invalid", { example: EXAMPLE })}
          </p>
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
