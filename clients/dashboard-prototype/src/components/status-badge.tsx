import { useTranslation } from "react-i18next";
import { CircleCheck, CircleX, HardHat, PencilLine, Receipt, Send, type LucideIcon } from "lucide-react";
import { Badge, type BadgeProps } from "@trislabcompany/framework-ui";
import type { ParseKeys } from "i18next";
import type { ProjectStatus } from "@/mocks/store";

// A stage is its icon and its words; the colour only helps.
const STAGES = {
  quoting: { variant: "outline", icon: PencilLine, label: "status.quoting" },
  sent: { variant: "info", icon: Send, label: "status.sent" },
  declined: { variant: "outline", icon: CircleX, label: "status.declined" },
  accepted: { variant: "success", icon: CircleCheck, label: "status.accepted" },
  building: { variant: "brand", icon: HardHat, label: "status.building" },
  invoiced: { variant: "default", icon: Receipt, label: "status.invoiced" },
} satisfies Record<ProjectStatus, { variant: BadgeProps["variant"]; icon: LucideIcon; label: ParseKeys<"projects"> }>;

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const { t } = useTranslation("projects");
  const { variant, icon: Icon, label } = STAGES[status];
  return (
    <Badge variant={variant} className="gap-1.5 text-sm">
      <Icon className="size-4" aria-hidden="true" />
      {t(label)}
    </Badge>
  );
}
