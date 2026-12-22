import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Construction } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { allItems, sectionOf } from "@/components/layout/nav-data";
import { EntityPageHeader } from "@/components/list";

// A place of the menu that is planned and not built yet. It says so, in the product's own words, and what the page will
// do, so the menu shows the whole product while the screens are made one by one.
export function PlannedPage() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const item = allItems.find((i) => i.planned && pathname.startsWith(i.to));
  if (!item) return null;
  const section = sectionOf(item.to);
  const name = t(item.labelKey);

  return (
    <div className="space-y-6">
      <EntityPageHeader
        icon={item.icon}
        title={name}
        description={section ? t("planned.module", { module: t(section.captionKey) }) : undefined}
      />
      <section aria-labelledby="planned-title" className="max-w-xl space-y-4 rounded-md border border-dashed border-border-strong bg-card p-6">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="grid size-10 place-items-center rounded-md bg-mark text-mark-foreground">
            <Construction className="size-5" />
          </span>
          <h2 id="planned-title" className="font-display text-xl font-semibold">
            {t("planned.title")}
          </h2>
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">{t("planned.what")}</p>
          <p className="mt-1 text-base">{item.hintKey ? t(item.hintKey) : null}</p>
        </div>
        <Button asChild variant="outline" className="min-h-11">
          <Link to="/projects">{t("planned.back")}</Link>
        </Button>
      </section>
    </div>
  );
}
