import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { FilesPanel } from "@/components/files-panel";
import { useConstruction } from "@/mocks/construction";
import { currentAccount, fullName } from "@/prototype/access";
import { NotFoundPage } from "@/pages/not-found";

// All the files of one site on a page of their own (the site page shows the latest three): plans of every discipline, the
// contract papers, photos. There is one place for a site's files; the old "files of the project" are these.
export function SiteFilesPage() {
  const { t } = useTranslation("construction");
  const { siteId } = useParams();
  const { sites } = useConstruction();
  const site = sites.find((s) => s.id === siteId);
  if (!site) return <NotFoundPage />;
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="space-y-2">
        <Link to={`/construction/sites/${site.id}`} className="inline-flex min-h-[var(--control-h)] items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-5" aria-hidden="true" />
          {site.name}
        </Link>
        <h1 className="font-display text-3xl font-semibold leading-tight">{t("sites.files.title", { name: site.name })}</h1>
      </div>
      <FilesPanel level="site" refId={site.id} refLabel={site.name} kinds={["plan", "contract", "photo", "other"]} who={fullName(currentAccount())} photo />
    </div>
  );
}
