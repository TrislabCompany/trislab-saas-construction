import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@trislabcompany/framework-ui";
import { allItems, sectionOf } from "@/components/layout/nav-data";
import { EntityPageHeader } from "@/components/list/entity-shell";
import { Sign } from "@/components/sign";

// A place of the menu that is planned and not built yet. It says so, in the product's own words, and what the page will
// do, so the menu shows the whole product while the screens are made one by one.
export function PlannedPage() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const item = allItems.find((i) => i.planned && pathname.startsWith(i.to));
  if (!item) return null;
  const section = sectionOf(item.to);

  return (
    <div className="space-y-6">
      <EntityPageHeader title={t(item.labelKey)} description={section ? t("planned.module", { module: t(section.captionKey) }) : undefined} />
      <section aria-labelledby="planned-title" className="max-w-prose space-y-4 border-t border-border pt-6">
        <h2 id="planned-title" className="flex items-center gap-2 font-display text-xl font-bold">
          <Sign kind="none" />
          {t("planned.title")}
        </h2>
        {item.hintKey && (
          <p className="text-base">
            <span className="block text-sm text-muted-foreground">{t("planned.what")}</span>
            {t(item.hintKey)}
          </p>
        )}
        <Button asChild variant="outline">
          <Link to="/overview">{t("planned.back")}</Link>
        </Button>
      </section>
    </div>
  );
}
