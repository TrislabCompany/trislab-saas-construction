import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Home, ShieldOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { featureOf } from "@/lib/permissions";
import { record } from "@/prototype/audit";

/**
 * What a route shows when the signed-in person lacks its permission (the dashboard's own view, laid over by the
 * prototype). It is also the place the event log learns that someone tried: one line, with the address, for every
 * page the person was refused. The menu and the buttons already hide what a person may not open, so a line here means
 * a typed address, a bookmark or an old link. In the real product the server writes this line, not the browser.
 */
export function ForbiddenView() {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  const logged = useRef("");

  useEffect(() => {
    if (logged.current === pathname) return;
    logged.current = pathname;
    const where = featureOf(pathname);
    record({ action: "accessDenied", module: where?.module, feature: where?.feature, target: pathname });
  }, [pathname]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6" data-testid="forbidden">
      <div className="flex w-full max-w-[420px] flex-col items-center text-center tl-enter">
        <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-[var(--color-muted)]">
          <ShieldOff className="size-6 text-muted-foreground/50" aria-hidden />
        </div>
        <h1 className="mb-2 font-display text-2xl font-semibold tracking-tight text-[var(--color-foreground)]">{t("forbidden.title")}</h1>
        <p className="mb-7 max-w-[360px] text-[14px] leading-relaxed text-[var(--color-muted-foreground)]">{t("forbidden.body")}</p>
        <Button asChild className="h-11 px-5 text-[14px] font-semibold">
          <Link to="/">
            <Home className="size-4" />
            <span>{t("forbidden.backHome")}</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
