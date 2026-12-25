import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { ParseKeys } from "i18next";
import type { Crumb } from "@/components/form-kit";
import { useConstruction } from "@/mocks/construction";

// The way from a site to its diary, tasks, defects, deliveries, orders and trips, and back. The address carries the site
// (`?site=`) from the site's page to the list and on to the form, so "back", "cancel" and "save" stay with that site.

export type SiteSection = "diary" | "tasks" | "defects" | "deliveries" | "orders" | "trips" | "extras";

const LABEL: Record<SiteSection, ParseKeys<"common">> = {
  diary: "nav.diary",
  tasks: "nav.tasks",
  defects: "nav.defects",
  deliveries: "nav.deliveries",
  orders: "nav.orders",
  trips: "nav.trips",
  extras: "nav.extras",
};

/**
 * `from` is the site the person came through, if any. `trail` leads over that site to the list and then to `current`
 * (leave it out on the list itself). `list` is the address of the list they came from, and `query` what a link on the
 * list adds so that the next page knows the site too.
 */
export function useSiteTrail(section: SiteSection, current?: string): { from: string | null; trail: Crumb[] | undefined; list: string; query: string } {
  const { t } = useTranslation("common");
  const [params] = useSearchParams();
  const { sites } = useConstruction();
  const site = sites.find((s) => s.id === params.get("site"));
  const base = `/construction/${section}`;
  if (!site) return { from: null, trail: undefined, list: base, query: "" };
  const query = `?site=${site.id}`;
  const list = `${base}${query}`;
  const trail: Crumb[] = [
    { label: t("nav.sites"), to: "/construction/sites" },
    { label: site.name, to: `/construction/sites/${site.id}` },
    current === undefined ? { label: t(LABEL[section]) } : { label: t(LABEL[section]), to: list },
    ...(current === undefined ? [] : [{ label: current }]),
  ];
  return { from: site.id, trail, list, query };
}
