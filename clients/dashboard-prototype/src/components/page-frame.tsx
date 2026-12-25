import { useEffect, type MouseEvent, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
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

  useEffect(() => startActivityLog(), []);
  // The page scrolls inside the shell's `main`, not the window, so the router's own scroll reset never runs: a new page
  // (a site opened from a list) always starts at the top.
  useEffect(() => {
    document.getElementById("main")?.scrollTo({ top: 0, left: 0 });
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    if (user?.id) logPageOpened(pathname, user.id);
  }, [pathname, user?.id]);

  const needed = writePermissionOf(pathname);
  const readOnly = needed !== undefined && user !== null && user !== undefined && !user.permissions.includes(needed);
  if (!readOnly) return <>{children}</>;

  const block = (event: MouseEvent) => {
    const target = event.target as Element | null;
    // Chat needs no permission of the page's feature (every member may chat), so its buttons always work.
    if (target?.closest(CHANGES) && !target.closest("[data-chat]")) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return (
    <div
      data-readonly
      onClickCapture={block}
      onSubmitCapture={(event) => {
        if (!(event.target as Element).closest("[data-chat]")) event.preventDefault();
      }}
      className="space-y-6 [&_.bg-destructive]:opacity-50 [&_.bg-primary:not([aria-pressed])]:opacity-50 [&_button[type=submit]]:opacity-50 [&_[data-chat]_.bg-primary]:opacity-100 [&_[data-chat]_button[type=submit]]:opacity-100"
    >
      {children}
    </div>
  );
}
