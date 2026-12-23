import { useTranslation } from "react-i18next";
import { Badge } from "@trislabcompany/framework-ui";
import { useFormat } from "@/hooks/use-format";
import { daysUntil, nextReminder, stateOf, type Expiry } from "@/lib/expiry";

/** One date that runs out, in words and with its state: "[Runs out soon]  Registration  12 June, in 21 days". */
export function ExpiryLine({ expiry, name, reminder }: { expiry: Expiry; name: string; reminder?: boolean }) {
  const { t } = useTranslation("common");
  const { date } = useFormat();
  const days = daysUntil(expiry.on);
  const state = stateOf(expiry);
  const when = days === 0 ? t("expiry.today") : days > 0 ? t("expiry.in", { count: days }) : t("expiry.ago", { count: -days });
  const next = reminder ? nextReminder(expiry) : null;
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-left text-sm">
      {state !== "ok" && <Badge variant={state === "expired" ? "danger" : "warning"}>{t(`expiry.state.${state}`)}</Badge>}
      <span className="text-muted-foreground">{name}</span>
      <span className={state === "ok" ? undefined : "font-semibold"}>
        {date(expiry.on)}, {when}
      </span>
      {next && <span className="basis-full text-muted-foreground">{t("expiry.next", { date: date(next.on) })}</span>}
    </span>
  );
}
