import { useId, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button, Input } from "@trislabcompany/framework-ui";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/list";
import { createProject } from "@/mocks/store";

// Starting a project asks for what the firm needs to talk to the client: a name, who it is for, where the site is.
export function NewProjectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation("projects");
  const navigate = useNavigate();
  const uid = useId();
  const [form, setForm] = useState({ name: "", client: "", clientEmail: "", address: "" });
  const [tried, setTried] = useState(false);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: event.target.value });
  const missing = { name: form.name.trim() === "", client: form.client.trim() === "" };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (missing.name || missing.client) return;
    const id = createProject({ ...form, name: form.name.trim(), client: form.client.trim() });
    toast.success(t("new.created", { name: form.name.trim() }));
    setForm({ name: "", client: "", clientEmail: "", address: "" });
    setTried(false);
    onOpenChange(false);
    void navigate(`/projects/${id}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("new.title")}</DialogTitle>
            <DialogDescription>{t("new.hint")}</DialogDescription>
          </DialogHeader>
          <Field id={`${uid}-name`} label={t("new.name")} required>
            <Input id={`${uid}-name`} value={form.name} onChange={set("name")} aria-invalid={tried && missing.name} className="h-11 text-base" autoFocus />
            {tried && missing.name && <p className="text-sm font-medium text-destructive">{t("new.required")}</p>}
          </Field>
          <Field id={`${uid}-client`} label={t("new.client")} required>
            <Input id={`${uid}-client`} value={form.client} onChange={set("client")} aria-invalid={tried && missing.client} className="h-11 text-base" />
            {tried && missing.client && <p className="text-sm font-medium text-destructive">{t("new.required")}</p>}
          </Field>
          <Field id={`${uid}-email`} label={t("new.email")} hint={t("new.emailHint")}>
            <Input id={`${uid}-email`} type="email" value={form.clientEmail} onChange={set("clientEmail")} className="h-11 text-base" />
          </Field>
          <Field id={`${uid}-address`} label={t("new.address")}>
            <Input id={`${uid}-address`} value={form.address} onChange={set("address")} className="h-11 text-base" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => onOpenChange(false)}>
              {t("new.cancel")}
            </Button>
            <Button type="submit" className="min-h-11">
              {t("new.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
