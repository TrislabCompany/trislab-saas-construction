import { useTranslation } from "react-i18next";
import { CircleCheck, CircleDashed, HardHat, KeyRound, type LucideIcon } from "lucide-react";
import { Badge, type BadgeProps } from "@trislabcompany/framework-ui";
import type { SiteStatus } from "@/mocks/construction";

// The stage of a construction site: to do, in progress, being handed over, closed. Its icon and its words; colour helps.
const STAGES: Record<SiteStatus, { variant: BadgeProps["variant"]; icon: LucideIcon }> = {
  todo: { variant: "outline", icon: CircleDashed },
  inProgress: { variant: "brand", icon: HardHat },
  handover: { variant: "info", icon: KeyRound },
  closed: { variant: "success", icon: CircleCheck },
};

export function SiteStatusBadge({ status }: { status: SiteStatus }) {
  const { t } = useTranslation("construction");
  const { variant, icon: Icon } = STAGES[status];
  return (
    <Badge variant={variant} className="gap-1.5 text-sm">
      <Icon className="size-4" aria-hidden="true" />
      {t(`siteStatus.${status}`)}
    </Badge>
  );
}
