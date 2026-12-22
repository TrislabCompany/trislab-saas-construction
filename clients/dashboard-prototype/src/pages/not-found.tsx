import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@trislabcompany/framework-ui";

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-4 py-10">
      <h1 className="font-display text-3xl font-semibold">{t("notFound.title")}</h1>
      <Button asChild variant="outline" className="min-h-11">
        <Link to="/projects">{t("notFound.back")}</Link>
      </Button>
    </div>
  );
}
