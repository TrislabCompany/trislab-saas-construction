import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Check, Megaphone, Plus } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { FormPage, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { EmptyState } from "@/components/list-kit";
import { useFormat } from "@/hooks/use-format";
import { ME, markRead, postAnnouncement, useHrm } from "@/mocks/hrm";
import { useState } from "react";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";

// The messages of the director to everyone, newest first, and who has read each: the owner sees "read by 2 of 4", a person
// confirms with one tap that they have read it. A new one is written on its own page (/hrm/announcements/new).
export function AnnouncementsPage() {
  const { t } = useTranslation("hrm");
  const { date } = useFormat();
  const { announcements, workers } = useHrm();
  const crew = workers.filter((w) => w.active && w.kind !== "subcontractor");
  const paged = usePaged(announcements);
  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/hrm/announcements/new">
        <Plus aria-hidden="true" />
        {t("ann.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={Megaphone} title={t("ann.title")} description={t("ann.description")}>
        {add}
      </EntityPageHeader>
      {announcements.length === 0 ? (
        <EmptyState title={t("ann.empty.title")} hint={t("ann.empty.hint")} action={add} />
      ) : (
        <>
        <ul className="space-y-4">
          {paged.rows.map((a) => {
            const read = a.readBy.includes(ME);
            return (
              <li key={a.id} className="space-y-3 rounded-md border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold">{a.title}</h2>
                  <Badge variant={a.readBy.length >= crew.length ? "success" : "outline"}>{t("ann.readBy", { read: a.readBy.length, total: crew.length })}</Badge>
                </div>
                <p className="whitespace-pre-wrap text-base">{a.body}</p>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">{t("ann.posted", { author: a.author, date: date(a.postedOn) })}</p>
                  {read ? (
                    <p className="flex items-center gap-1.5 text-sm font-medium text-success-text">
                      <Check className="size-4" aria-hidden="true" />
                      {t("ann.youRead")}
                    </p>
                  ) : (
                    <Button variant="outline" className="min-h-[var(--control-h)]" onClick={() => markRead(a.id, ME)}>
                      <Check aria-hidden="true" />
                      {t("ann.markRead")}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <Pager {...paged.pager} />
        </>
      )}
    </div>
  );
}

export function AnnouncementFormPage() {
  const { t } = useTranslation("hrm");
  const { t: tc } = useTranslation("common");
  const navigate = useNavigate();
  const { tried, attempt } = useTried();
  const [form, setForm] = useState({ title: "", body: "" });
  const missing = { title: form.title.trim() === "", body: form.body.trim() === "" };

  return (
    <FormPage
      title={t("ann.form.title")}
      description={t("ann.form.hint")}
      backTo="/hrm/announcements"
      backLabel={t("ann.title")}
      submitLabel={t("ann.form.save")}
      onSubmit={() => {
        attempt();
        if (missing.title || missing.body) return false;
        postAnnouncement({ title: form.title.trim(), body: form.body.trim() });
        toast.success(t("ann.form.saved"));
        void navigate("/hrm/announcements");
      }}
    >
      <TextField label={t("ann.form.name")} required value={form.title} onChange={(title) => setForm({ ...form, title })} error={tried && missing.title && tc("form.required")} autoFocus />
      <TextAreaField label={t("ann.form.body")} required value={form.body} onChange={(body) => setForm({ ...form, body })} error={tried && missing.body && tc("form.required")} />
    </FormPage>
  );
}
