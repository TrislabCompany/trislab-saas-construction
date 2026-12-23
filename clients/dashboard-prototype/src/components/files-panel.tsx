import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Camera, FileText, Image, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { NativeSelect } from "@/components/controls";
import { useFormat } from "@/hooks/use-format";
import { DISCIPLINES, addFile, filesAt, removeFile, useFiles, type Discipline, type FileKind, type FileLevel } from "@/mocks/files";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";

const kindOfName = (name: string, fallback: FileKind): FileKind => (/\.(jpe?g|png|webp|heic)$/i.test(name) ? "photo" : fallback);

// The files of one thing, at the level they belong to: a person, a project, a site, a day of the diary, or the firm. The
// same panel stands on every page that has files, so a person adds one the same way everywhere: pick the kind (and the
// discipline for a plan), then choose a file. It is a block of the page, not a dialog. `who` is the person adding.
export function FilesPanel({
  level,
  refId,
  refLabel,
  kinds,
  who,
  photo,
}: {
  level: FileLevel;
  refId: string;
  refLabel: string;
  kinds: FileKind[];
  who: string;
  /** Show a "Take a photo" button that opens the phone's camera. */
  photo?: boolean;
}) {
  const { t } = useTranslation("attach");
  const { date, number } = useFormat();
  const state = useFiles();
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<FileKind>(kinds[0]!);
  const [discipline, setDiscipline] = useState<Discipline>("architect");
  const [filter, setFilter] = useState<Discipline | "all">("all");
  const own = filesAt(state, level, refId);
  const shown = own.filter((f) => filter === "all" || f.discipline === filter);
  const paged = usePaged(shown, `${level}${refId}${filter}`);
  const withDiscipline = level === "site";
  const id = `files-${level}-${refId || "firm"}`;

  const add = (name: string, sizeKb: number, chosen: FileKind) => {
    addFile({ level, ref: refId, refLabel, name, kind: chosen, discipline: withDiscipline && chosen === "plan" ? discipline : null, sizeKb, addedBy: who });
    toast.success(t("added", { name }));
  };
  const chosen = (file: File | undefined, fallback: FileKind) => {
    if (file) add(file.name, Math.max(1, Math.round(file.size / 1024)), kindOfName(file.name, fallback));
  };

  return (
    <section aria-labelledby={id} className="space-y-3">
      <div>
        <h2 id={id} className="font-display text-xl font-semibold">
          {t(`level.${level}`)}
        </h2>
        <p className="text-sm text-muted-foreground">{t(`hint.${level}`)}</p>
      </div>

      {withDiscipline && own.some((f) => f.discipline) && (
        <label className="block space-y-1 text-sm font-medium sm:max-w-72">
          {t("filter")}
          <NativeSelect value={filter} onChange={(e) => setFilter(e.target.value as Discipline | "all")}>
            <option value="all">{t("filterAll")}</option>
            {DISCIPLINES.map((d) => (
              <option key={d} value={d}>
                {t(`discipline.${d}`)}
              </option>
            ))}
          </NativeSelect>
        </label>
      )}

      {shown.length === 0 ? (
        <p className="text-base text-muted-foreground">{t("empty")}</p>
      ) : (
        <>
        <ul className="zebra divide-y divide-border border-y border-border">
          {paged.rows.map((f) => {
            const Icon = f.kind === "photo" ? Image : FileText;
            return (
              <li key={f.id} className="flex items-center gap-3 py-2">
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-[length:var(--type-row)] font-bold leading-snug [overflow-wrap:anywhere]">{f.name}</p>
                  {/* A kind of file is not a state: words, with no sign. */}
                  <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">{[t(`kind.${f.kind}`), f.discipline && t(`discipline.${f.discipline}`)].filter(Boolean).join(", ")}</span>
                    <span>{t("size", { size: number(f.sizeKb) })}</span>
                    <span>{t("by", { who: f.addedBy, date: date(f.addedOn) })}</span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-[var(--control-h)]"
                  aria-label={t("remove", { name: f.name })}
                  onClick={() => {
                    removeFile(f.id);
                    toast(t("removed", { name: f.name }));
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ul>
        <Pager {...paged.pager} />
        </>
      )}

      <div className="flex flex-wrap items-end gap-3">
        {kinds.length > 1 && (
          <label className="space-y-1 text-sm font-medium">
            {t("kind")}
            <NativeSelect value={kind} onChange={(e) => setKind(e.target.value as FileKind)}>
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {t(`kind.${k}`)}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
        {withDiscipline && kind === "plan" && (
          <label className="space-y-1 text-sm font-medium">
            {t("discipline")}
            <NativeSelect value={discipline} onChange={(e) => setDiscipline(e.target.value as Discipline)}>
              {DISCIPLINES.map((d) => (
                <option key={d} value={d}>
                  {t(`discipline.${d}`)}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
        <input ref={picker} type="file" className="sr-only" tabIndex={-1} aria-label={`${t("choose")} (${t(`level.${level}`)})`} onChange={(e) => { chosen(e.target.files?.[0], kind); e.target.value = ""; }} />
        <Button type="button" className="min-h-[var(--control-h)]" onClick={() => picker.current?.click()}>
          <Upload aria-hidden="true" />
          {t("choose")}
        </Button>
        {photo && (
          <>
            <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-label={`${t("photo")} (${t(`level.${level}`)})`} onChange={(e) => { chosen(e.target.files?.[0], "photo"); e.target.value = ""; }} />
            <Button type="button" variant="outline" className="min-h-[var(--control-h)]" onClick={() => camera.current?.click()}>
              <Camera aria-hidden="true" />
              {t("photo")}
            </Button>
          </>
        )}
        <Button type="button" variant="ghost" className="min-h-[var(--control-h)]" onClick={() => add(t(`exampleName.${kind}`), 120 + own.length * 37, kind)}>
          <Plus aria-hidden="true" />
          {t("example")}
        </Button>
      </div>
    </section>
  );
}
