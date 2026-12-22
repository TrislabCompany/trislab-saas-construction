import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@trislabcompany/framework-ui";

// The places in the navigation whose screens are drawn in a later round of step 1.1.5.
export function NotDrawnPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-3 py-10">
      <h1 className="font-display text-3xl font-semibold">{t("notDrawn.title")}</h1>
      <p className="max-w-prose text-base text-muted-foreground">{t("notDrawn.hint")}</p>
      <Button asChild variant="outline" className="min-h-11">
        <Link to="/projects">{t("notDrawn.back")}</Link>
      </Button>
    </div>
  );
}
