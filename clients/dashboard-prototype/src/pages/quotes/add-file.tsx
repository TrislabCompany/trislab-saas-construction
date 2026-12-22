import { useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, FileText, Image, Ruler, Upload, type LucideIcon } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { addFile, projectOf, useDb, type FileKind } from "@/mocks/store";
import { NotFoundPage } from "@/pages/not-found";

type Example = { kind: FileKind; name: string; sizeKb: number; icon: LucideIcon };
const EXAMPLES: Example[] = [
  { kind: "bill", name: "Popis del – nova streha.pdf", sizeKb: 760, icon: FileText },
  { kind: "drawing", name: "Načrt, tloris.pdf", sizeKb: 4300, icon: Ruler },
  { kind: "photo", name: "Fotografija objekta.jpg", sizeKb: 2480, icon: Image },
];

const kindOf = (name: string): FileKind => {
  const lower = name.toLowerCase();
  if (/\.(jpe?g|png|webp|heic)$/.test(lower)) return "photo";
  if (/\.(pdf|xlsx?|csv)$/.test(lower) && /popis|bill|predra/.test(lower)) return "bill";
  return "drawing";
};

// A file for the project: one of the person's own, or one of three examples so the prototype can be walked through
// without one at hand. A bill of quantities is read at once; its lines wait for the person to check them. A page of the
// project (/quotes/projects/:id/files/new), not a dialog: on a phone the file picker and the list have the whole screen.
export function AddFilePage() {
  const { t } = useTranslation("projects");
  const { projectId } = useParams();
  const navigate = useNavigate();
  const project = projectOf(useDb(), projectId);
  const input = useRef<HTMLInputElement>(null);
  if (!project) return <NotFoundPage />;

  const add = (file: { name: string; sizeKb: number; kind: FileKind }) => {
    addFile(project.id, file);
    toast.success(file.kind === "bill" ? t("files.added.bill", { name: file.name }) : t("files.added", { name: file.name }));
    void navigate(`/quotes/projects/${project.id}`);
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="space-y-2">
        <Link to={`/quotes/projects/${project.id}`} className="inline-flex min-h-[var(--control-h)] items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-5" aria-hidden="true" />
          {project.name}
        </Link>
        <h1 className="font-display text-3xl font-semibold leading-tight">{t("files.dialog.title")}</h1>
        <p className="text-base text-muted-foreground">{t("files.dialog.hint")}</p>
      </div>
      <input
        ref={input}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-label={t("files.dialog.choose")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) add({ name: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)), kind: kindOf(file.name) });
          event.target.value = "";
        }}
      />
      <Button className="min-h-[var(--control-h)] w-full" onClick={() => input.current?.click()}>
        <Upload aria-hidden="true" />
        {t("files.dialog.choose")}
      </Button>
      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{t("files.dialog.examples")}</p>
        <ul className="space-y-2">
          {EXAMPLES.map(({ kind, name, sizeKb, icon: Icon }) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => add({ name, sizeKb, kind })}
                className="flex min-h-[var(--control-h)] w-full items-center gap-3 rounded-md border border-border-strong px-3 text-left text-base hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{t(`files.kind.${kind}`)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
