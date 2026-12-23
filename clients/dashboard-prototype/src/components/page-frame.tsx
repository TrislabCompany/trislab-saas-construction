import { useEffect, type MouseEvent, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Eye } from "lucide-react";
import { useAuth } from "@/auth/use-auth";
import { writePermissionOf } from "@/lib/permissions";
import { logPageOpened, startActivityLog } from "@/prototype/activity";

// What every page of a feature gets from the app: the read-only note and guard for a person who may read the feature and
// not change it, and the watch that writes the event log (a page with personal data was opened, a change was saved).

// A button that changes something: the primary and the danger buttons, and a form's submit. A filter, a tab, a link to a
// page and a "back" are not, so a person who may only read can still search and look around.
const CHANGES = 'button[type="submit"], button.bg-primary, a.bg-primary, button.bg-destructive, [data-write]';

export function PageFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { t } = useTranslation("common");

  useEffect(() => startActivityLog(), []);
  useEffect(() => {
    if (user?.id) logPageOpened(pathname, user.id);
  }, [pathname, user?.id]);

  const needed = writePermissionOf(pathname);
  const readOnly = needed !== undefined && user !== null && user !== undefined && !user.permissions.includes(needed);
  if (!readOnly) return <>{children}</>;

  const block = (event: MouseEvent) => {
    const target = event.target as Element | null;
    if (target?.closest(CHANGES)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return (
    <div
      data-readonly
      onClickCapture={block}
      onSubmitCapture={(event) => event.preventDefault()}
      className="space-y-6 [&_.bg-destructive]:opacity-50 [&_.bg-primary:not([aria-pressed])]:opacity-50 [&_button[type=submit]]:opacity-50"
    >
      <div role="note" className="flex items-start gap-3 rounded-md border border-border-strong bg-surface-4/60 px-4 py-3">
        <Eye className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <p>
          <span className="font-semibold">{t("readonly.title")}</span> <span className="text-muted-foreground">{t("readonly.body")}</span>
        </p>
      </div>
      {children}
    </div>
  );
}
