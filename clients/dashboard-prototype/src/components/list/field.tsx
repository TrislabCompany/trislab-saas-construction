import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** A field of the dashboard's own dialogs and settings, laid over so that it reads like a field of components/form-kit.tsx. */
export function Field({ id, label, hint, required, children }: { id: string; label: string; hint?: string; required?: boolean; children: ReactNode }) {
  const { t } = useTranslation("common");
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-base font-semibold">
        {label}
        {required && <span className="sr-only"> {t("field.required")}</span>}
      </label>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      {children}
    </div>
  );
}
