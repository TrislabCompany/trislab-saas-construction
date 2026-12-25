import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { PrototypeKit } from "@trislabcompany/framework-ui-prototype";
import { usePageSizes } from "@/lib/page-size";

// What the kits of framework-ui-prototype ask of Construction: their few texts in the language on screen (the package
// has English and Slovenian only, so all of them come from the prototype's own catalogs) and the rows per page.
export function ConstructionKit({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation("common");
  const pageSizes = usePageSizes();
  const texts = {
    cancel: t("action.cancel"),
    optional: t("form.optional"),
    breadcrumb: t("crumbs.label"),
    pagination: t("pager.label"),
    previousPage: t("pager.previous"),
    nextPage: t("pager.next"),
    back: t("pager.back"),
    forward: t("pager.forward"),
    range: (from: number, to: number, total: number) => t("pager.range", { from, to, total }),
  };
  return (
    <PrototypeKit pageSizes={pageSizes} texts={{ [i18n.resolvedLanguage ?? i18n.language]: texts }}>
      {children}
    </PrototypeKit>
  );
}
