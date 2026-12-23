import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import type { EntityPageHeader as DashboardHeader } from "../../../../dashboard/src/components/list/entity-shell";

// The dashboard's list parts, with one of them drawn anew: the header of every page. It is the title, one line of help
// and the actions. The icon tile is gone (the menu already shows the icon of the page) and so is the 11 px counter.
export {
  EntityEmpty,
  EntityFilterPill,
  EntityInitialsAvatar,
  EntityListCard,
  EntityListHeader,
  EntityListLoading,
  EntityListRow,
  EntityMobileCard,
  EntityPager,
  EntitySearch,
  EntityStatusBadge,
} from "../../../../dashboard/src/components/list/entity-shell";
export type { EntityStatusTone, EntityUnit } from "../../../../dashboard/src/components/list/entity-shell";

type HeaderProps = ComponentProps<typeof DashboardHeader>;

export function EntityPageHeader({ title, total, unit = "item", description, children }: Omit<HeaderProps, "icon"> & { /** The dashboard's pages pass one; it is not drawn. */ icon?: HeaderProps["icon"] }) {
  const { t } = useTranslation();
  const counted = total !== undefined && total !== null ? t(`unit.${unit}`, { count: total }) : null;
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h1 className="font-display text-3xl font-bold">{title}</h1>
        {(description || counted) && (
          <p className="max-w-prose text-base text-muted-foreground">
            {description}
            {description && counted && " "}
            {counted}
          </p>
        )}
      </div>
      {/* On a phone the actions are as wide as the thumb's reach; on a wide screen they stand at the end of the title. */}
      {children && <div className="flex w-full shrink-0 flex-wrap gap-2 *:flex-1 sm:w-auto sm:*:flex-none">{children}</div>}
    </header>
  );
}
