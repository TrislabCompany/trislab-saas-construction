import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { PRODUCT_BRAND } from "@/components/layout/nav-data";
import { NativeSelect } from "@/components/controls";
import { changeLanguage, LANGUAGES } from "@/i18n";

// The frame of the sign-in, forgot-password, reset-password and confirm-email pages: the product's mark, one column and
// the language, because a person who can't read the page can't look for the setting behind the sign-in.

/** The page's headline: `lead`, `accent` and `trail` are one sentence in one colour. */
export function AuthHeadline({ lead, accent, trail }: { lead?: string; accent?: string; trail?: string }) {
  return (
    <h1 className="mb-2 font-display text-3xl font-bold">
      {lead && <>{lead} </>}
      {accent}
      {trail}
    </h1>
  );
}

export function AuthShell({ children, footer }: { children: ReactNode; /** A row under the form, such as "Back to sign in". */ footer?: ReactNode }) {
  const { t, i18n } = useTranslation("auth");
  const { t: tc } = useTranslation("common");
  const onSelectLanguage = (tag: string) => {
    changeLanguage(tag).catch((error: unknown) => {
      console.warn(`[i18n] could not load the ${tag} catalog; staying on ${i18n.resolvedLanguage}.`, error);
      toast.error(tc("language.loadFailed"), { description: tc("language.loadFailedDetail") });
    });
  };
  return (
    <div className="flex min-h-dvh flex-col bg-background px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-4">
        <span className="flex items-center gap-3 font-display text-xl font-bold">
          <span aria-hidden="true" className="brand-mark grid size-10 shrink-0 place-items-center rounded-[var(--radius)] bg-primary text-primary-foreground">
            {PRODUCT_BRAND.name.charAt(0).toUpperCase()}
          </span>
          {PRODUCT_BRAND.name}
        </span>
        <NativeSelect aria-label={tc("language")} value={i18n.resolvedLanguage} onChange={(event) => onSelectLanguage(event.target.value)} className="w-auto">
          {LANGUAGES.map((l) => (
            <option key={l.tag} value={l.tag} lang={l.tag}>
              {l.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <main className="mx-auto w-full max-w-md flex-1 pt-12 sm:pt-20">
        {children}
        {footer && <div className="mt-6 text-base">{footer}</div>}
        <p className="mt-10 border-t border-border pt-4 text-sm text-muted-foreground">{t("shell.encrypted")}</p>
      </main>
    </div>
  );
}
