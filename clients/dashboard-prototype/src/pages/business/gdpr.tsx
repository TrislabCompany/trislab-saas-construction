import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Download, LockKeyhole, Trash2 } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow } from "@/components/list-kit";
import { NativeSelect } from "@/components/controls";
import { useAuth } from "@/auth/use-auth";
import { useFormat } from "@/hooks/use-format";
import { TREE, permissionName } from "@/lib/permissions";
import { closeRequest, exportSubject, openRequest, personalDataAccess, subjects, useDataRequests, type Subject } from "@/mocks/privacy";
import { useAudit } from "@/prototype/audit";

// Data protection (GDPR) of the firm, on one page: what personal data it holds and why, who in the firm may read it,
// the requests of the people it holds data about (their data, or its erasure; the firm answers within a month), and a
// way into the event log filtered to the lines that touched personal data. The categories and periods are the example
// firm's; the real firm sets its own.

const CATEGORIES = ["employees", "students", "subcontractors", "customers", "hours", "accounts"] as const;

export function GdprPage() {
  const { t, i18n } = useTranslation("access");
  const lng = i18n.language.startsWith("sl") ? "sl" : "en";
  const { date } = useFormat();
  const { user } = useAuth();
  const canChange = user?.permissions.includes(permissionName("business", "gdpr", "write") ?? "") ?? false;
  const requests = useDataRequests();
  const log = useAudit();
  const everyone = subjects();
  const [subjectId, setSubjectId] = useState("");
  const subject: Subject | undefined = everyone.find((s) => s.id === subjectId);
  const access = personalDataAccess();
  const touched = log.filter((e) => e.personal).length;

  const download = (s: Subject) => {
    const blob = new Blob([exportSubject(s)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `podatki-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("gdpr.exportReady", { name: s.name }));
  };

  return (
    <div className="space-y-10">
      <EntityPageHeader icon={LockKeyhole} title={t("gdpr.title")} description={t("gdpr.description")} />

      <section aria-labelledby="gdpr-held" className="space-y-3">
        <h2 id="gdpr-held" className="font-display text-xl font-semibold">{t("gdpr.held.title")}</h2>
        <p className="max-w-3xl text-muted-foreground">{t("gdpr.held.hint")}</p>
        <DataList>
          {CATEGORIES.map((c) => (
            <DataRow key={c} title={t(`gdpr.held.${c}.name`)} meta={t(`gdpr.held.${c}.why`)} aside={<span className="block text-sm text-muted-foreground">{t(`gdpr.held.${c}.keep`)}</span>} />
          ))}
        </DataList>
      </section>

      <section aria-labelledby="gdpr-access" className="space-y-3">
        <h2 id="gdpr-access" className="font-display text-xl font-semibold">{t("gdpr.access.title")}</h2>
        <p className="max-w-3xl text-muted-foreground">{t("gdpr.access.hint")}</p>
        <DataList>
          {access.map((a) => {
            const m = TREE.find((x) => x.id === a.module);
            const f = m?.features.find((x) => x.id === a.feature);
            return (
              <DataRow
                key={`${a.module}/${a.feature}`}
                title={`${m?.[lng] ?? a.module} › ${f?.[lng] ?? a.feature}`}
                meta={a.people.length > 0 ? a.people.join(", ") : t("gdpr.access.nobody")}
                aside={<span className="text-sm text-muted-foreground">{t("gdpr.access.count", { count: a.people.length })}</span>}
              />
            );
          })}
        </DataList>
        <p className="text-sm text-muted-foreground">
          {t("gdpr.access.change")} <Link className="font-medium text-primary underline underline-offset-2" to="/identity/roles">{t("gdpr.access.rolesLink")}</Link>
        </p>
      </section>

      <section aria-labelledby="gdpr-requests" className="space-y-4">
        <h2 id="gdpr-requests" className="font-display text-xl font-semibold">{t("gdpr.requests.title")}</h2>
        <p className="max-w-3xl text-muted-foreground">{t("gdpr.requests.hint")}</p>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex w-full flex-col gap-1.5 sm:w-auto sm:min-w-64 text-sm font-medium">
            {t("gdpr.requests.who")}
            <NativeSelect value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">{t("gdpr.requests.choose")}</option>
              {everyone.map((s) => (
                <option key={`${s.kind}-${s.id}`} value={s.id}>
                  {s.name} ({t(`gdpr.kind.${s.kind}`)})
                </option>
              ))}
            </NativeSelect>
          </label>
          <Button variant="outline" className="min-h-[var(--control-h)]" disabled={!subject} onClick={() => subject && download(subject)}>
            <Download aria-hidden="true" />
            {t("gdpr.requests.export")}
          </Button>
          <Button
            variant="outline"
            className="min-h-[var(--control-h)]"
            data-write
            disabled={!subject || !canChange}
            onClick={() => {
              if (!subject) return;
              openRequest("erase", subject);
              toast.success(t("gdpr.requests.erasureOpened", { name: subject.name }));
              setSubjectId("");
            }}
          >
            <Trash2 aria-hidden="true" />
            {t("gdpr.requests.erase")}
          </Button>
        </div>

        {requests.length === 0 ? (
          <p className="text-muted-foreground">{t("gdpr.requests.none")}</p>
        ) : (
          <DataList>
            {requests.map((r) => (
              <DataRow
                key={r.id}
                title={r.subject}
                badge={
                  <>
                    <Badge variant="outline">{t(`gdpr.requests.kind.${r.kind}`)}</Badge>
                    <Badge variant={r.status === "done" ? "success" : "warning"}>{t(`gdpr.requests.status.${r.status}`)}</Badge>
                  </>
                }
                meta={r.status === "done" ? t("gdpr.requests.closed", { date: date(r.closedAt ?? r.at) }) : t("gdpr.requests.due", { date: date(r.due) })}
                actions={
                  r.status === "open" && canChange ? (
                    <Button
                      variant="outline"
                      className="min-h-11"
                      data-write
                      onClick={() => {
                        closeRequest(r.id);
                        toast.success(t("gdpr.requests.closedToast", { name: r.subject }));
                      }}
                    >
                      {t("gdpr.requests.close")}
                    </Button>
                  ) : undefined
                }
              />
            ))}
          </DataList>
        )}
      </section>

      <section aria-labelledby="gdpr-log" className="space-y-2">
        <h2 id="gdpr-log" className="font-display text-xl font-semibold">{t("gdpr.log.title")}</h2>
        <p className="max-w-3xl text-muted-foreground">{t("gdpr.log.hint", { count: touched })}</p>
        <Button asChild variant="outline" className="min-h-[var(--control-h)]">
          <Link to="/business/audit">{t("gdpr.log.open")}</Link>
        </Button>
      </section>
    </div>
  );
}
