import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sign } from "@/components/sign";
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
    <div className="space-y-4 py-8" data-testid="forbidden">
      <h1 className="flex items-start gap-3 font-display text-3xl font-bold">
        <Sign kind="stop" className="mt-1.5" />
        {t("forbidden.title")}
      </h1>
      <p className="max-w-prose text-base text-muted-foreground">{t("forbidden.body")}</p>
      <Button asChild>
        <Link to="/">{t("forbidden.backHome")}</Link>
      </Button>
    </div>
  );
}
