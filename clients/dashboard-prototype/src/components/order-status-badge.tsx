import { useTranslation } from "react-i18next";
import { CircleCheck, CircleDashed, Loader, type LucideIcon } from "lucide-react";
import { Badge, type BadgeProps } from "@trislabcompany/framework-ui";
import type { OrderStatus } from "@/mocks/orders";

// The state of an order: open, in progress, done. Its icon and its words; colour helps.
const STAGES: Record<OrderStatus, { variant: BadgeProps["variant"]; icon: LucideIcon }> = {
  open: { variant: "outline", icon: CircleDashed },
  inProgress: { variant: "brand", icon: Loader },
  done: { variant: "success", icon: CircleCheck },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useTranslation("procurement");
  const { variant, icon: Icon } = STAGES[status];
  return (
    <Badge variant={variant} className="gap-1.5 text-sm">
      <Icon className="size-4" aria-hidden="true" />
      {t(`orders.status.${status}`)}
    </Badge>
  );
}
