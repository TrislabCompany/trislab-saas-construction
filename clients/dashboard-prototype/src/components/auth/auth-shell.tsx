import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ShieldCheck } from "lucide-react";
import { PRODUCT_BRAND } from "@/components/layout/nav-data";

// The frame of the sign-in, forgot-password, reset-password and confirm-email pages, with the product's own name:
// "Construction", the same mark and wordmark as the menu, not the framework's. Sentence case throughout, and no
// technical words (no "JWT") in what a site manager reads.

/** The page's headline: `lead`, the `accent` in the brand colour, then `trail`. */
export function AuthHeadline({ lead, accent, trail }: { lead?: string; accent?: string; trail?: string }) {
  return (
    <h1 className="mb-1.5 font-display text-[22px] font-semibold tracking-tight text-[var(--color-foreground)]">
      {lead && <>{lead} </>}
      {accent && <span className="text-[var(--color-primary)]">{accent}</span>}
      {trail && <>{trail}</>}
    </h1>
  );
}

export function AuthShell({
  children,
  footer,
}: {
  /** The card body. */
  children: ReactNode;
  /** A row under the card, such as the "Back to sign in" link. */
  footer?: ReactNode;
}) {
  const { t } = useTranslation("auth");
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--color-background)] px-5 py-8 sm:py-12">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          className="absolute -top-[25%] -left-[15%] h-[70vw] w-[70vw] rounded-full blur-[140px]"
          style={{ backgroundColor: "color-mix(in oklab, var(--color-primary) 5%, transparent)" }}
        />
        <div
          className="absolute -bottom-[20%] -right-[10%] h-[55vw] w-[55vw] rounded-full blur-[120px]"
          style={{ backgroundColor: "color-mix(in oklab, var(--color-saffron) 7%, transparent)" }}
        />
      </div>

      <div className="relative z-10 w-full max-w-[420px] tl-enter tl-enter-1">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="brand-mark grid size-9 shrink-0 place-items-center rounded-lg font-display text-[15px] font-bold text-[var(--color-primary-foreground)]"
            >
              {PRODUCT_BRAND.name.charAt(0).toUpperCase()}
            </span>
            <span className="font-display text-[26px] font-semibold tracking-tight text-[var(--color-foreground)]">
              {PRODUCT_BRAND.name}
            </span>
          </div>
          <p className="mt-3 max-w-[32ch] text-[13px] leading-snug text-muted-foreground">{t("shell.tagline")}</p>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-card/85 backdrop-blur-xl shadow-[0_1px_3px_color-mix(in_oklab,var(--shadow-color)_4%,transparent),0_8px_24px_color-mix(in_oklab,var(--shadow-color)_6%,transparent)]">
          <div className="px-6 py-7 sm:px-8 sm:py-9">{children}</div>
        </div>

        {footer && <div className="mt-6 text-center text-[12.5px] text-[var(--color-muted-foreground)]">{footer}</div>}

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-[var(--color-muted-foreground)]">
          <ShieldCheck className="size-3" aria-hidden />
          <span>{t("shell.encrypted")}</span>
        </div>
      </div>
    </div>
  );
}
