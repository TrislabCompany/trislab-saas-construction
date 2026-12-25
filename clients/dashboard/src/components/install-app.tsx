import { useTranslation } from "react-i18next";
import { Download, Share, WifiOff } from "lucide-react";
import { Button } from "@trislabcompany/framework-ui";
import { Sign } from "@/components/sign";
import { install, update, usePwa } from "@/lib/pwa";

/** The way to put the app on the home screen. It is nothing when the app is there already or the browser can't. */
export function InstallApp({ compact }: { compact?: boolean }) {
  const { t } = useTranslation("common");
  const { canInstall, installed, isApple } = usePwa();
  if (installed) return compact ? null : <p className="flex items-center gap-2 text-base"><Sign kind="safe" />{t("pwa.installed")}</p>;
  if (canInstall) {
    return (
      <Button variant={compact ? "ghost" : "outline"} className={compact ? "my-2 w-full !justify-start" : undefined} onClick={() => void install()}>
        <Download aria-hidden="true" />
        {t("pwa.install")}
      </Button>
    );
  }
  if (isApple) {
    return (
      <p className="flex items-start gap-3 py-3 text-sm text-muted-foreground">
        <Share className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        {t("pwa.installApple")}
      </p>
    );
  }
  return compact ? null : <p className="text-base text-muted-foreground">{t("pwa.installOther")}</p>;
}

/** One line over the page when the phone has no connection or a new version waits. Nothing on a normal day. */
export function ConnectionBar() {
  const { t } = useTranslation("common");
  const { online, updateReady } = usePwa();
  return (
    <div role="status" data-app-chrome>
      {!online && (
        <p className="flex items-center gap-3 bg-mark px-4 py-2.5 text-base font-semibold text-mark-foreground lg:px-10">
          <WifiOff className="size-5 shrink-0" aria-hidden="true" />
          {t("pwa.offline")}
        </p>
      )}
      {online && updateReady && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-secondary px-4 py-2 lg:px-10">
          <p className="text-base">{t("pwa.updateReady")}</p>
          <Button variant="outline" onClick={update}>
            {t("pwa.update")}
          </Button>
        </div>
      )}
    </div>
  );
}
