import { createFrameworkI18n, namespacesFromGlob, SUPPORTED_LANGUAGES, type Catalog, type CatalogLoader } from "@trislabcompany/framework-ui";
import { identityTranslations } from "@trislabcompany/module-identity";
import { partiesTranslations } from "@trislabcompany/module-parties";
import dashboardCommon from "../../dashboard/src/locales/en-US/common.json";
import enAuth from "../../dashboard/src/locales/en-US/auth.json";
import enNotifications from "../../dashboard/src/locales/en-US/notifications.json";
import enCommon from "@/locales/en-US/common.json";
import ownAuth from "@/locales/en-US/auth.json";

// The same set-up as clients/dashboard, whose catalogs it reads in place: its texts are the dashboard's own, and what
// the prototype draws adds its own keys on top. A key both have takes the prototype's text, so a changed word of the
// shell (docs/prototypes.md) is one line in this folder's common.json.
export const SUPPORTED = SUPPORTED_LANGUAGES;

const eagerCatalogs = {
  common: { ...dashboardCommon, ...enCommon },
  auth: { ...enAuth, ...ownAuth },
  notifications: enNotifications,
} satisfies Record<string, Catalog>;

const lazyCatalogs = {
  // The dashboard's namespaces its settings and shell use.
  settings: () => import("../../dashboard/src/locales/en-US/settings.json"),
  files: () => import("../../dashboard/src/locales/en-US/files.json"),
  commandPalette: () => import("../../dashboard/src/locales/en-US/commandPalette.json"),
  subscription: () => import("../../dashboard/src/locales/en-US/subscription.json"),
  ...identityTranslations["en-US"],
  ...partiesTranslations["en-US"],
  // What the prototype draws.
  projects: () => import("@/locales/en-US/projects.json"),
  review: () => import("@/locales/en-US/review.json"),
  quote: () => import("@/locales/en-US/quote.json"),
  prices: () => import("@/locales/en-US/prices.json"),
  hours: () => import("@/locales/en-US/hours.json"),
  diary: () => import("@/locales/en-US/diary.json"),
  prefs: () => import("@/locales/en-US/prefs.json"),
  crm: () => import("@/locales/en-US/crm.json"),
  construction: () => import("@/locales/en-US/construction.json"),
  procurement: () => import("@/locales/en-US/procurement.json"),
  hrm: () => import("@/locales/en-US/hrm.json"),
  assets: () => import("@/locales/en-US/assets.json"),
  schedule: () => import("@/locales/en-US/schedule.json"),
  finance: () => import("@/locales/en-US/finance.json"),
  overview: () => import("@/locales/en-US/overview.json"),
  overviews: () => import("@/locales/en-US/overviews.json"),
  attach: () => import("@/locales/en-US/attach.json"),
  chat: () => import("@/locales/en-US/chat.json"),
  setup: () => import("@/locales/en-US/setup.json"),
  access: () => import("@/locales/en-US/access.json"),
} satisfies Record<string, () => Promise<{ default: Catalog }>>;

export type LazyNamespace = keyof typeof lazyCatalogs;

// What src/i18next.d.ts checks every t() key against.
export type Catalogs = typeof eagerCatalogs & {
  [K in LazyNamespace]: Awaited<ReturnType<(typeof lazyCatalogs)[K]>>["default"];
};

/** The dashboard's Slovenian catalog of a namespace and the prototype's, as one: the prototype's text wins. */
function merged(base: CatalogLoader | undefined, over: CatalogLoader): CatalogLoader {
  if (!base) return over;
  return async () => {
    const [a, b] = await Promise.all([base(), over()]);
    return { default: { ...a.default, ...b.default } };
  };
}

const dashboardSl = namespacesFromGlob(import.meta.glob("../../dashboard/src/locales/sl-SI/*.json"));
const ownSl = namespacesFromGlob(import.meta.glob("./locales/sl-SI/*.json"));
const slovenian: Record<string, CatalogLoader> = { ...dashboardSl, ...ownSl };
for (const name of Object.keys(ownSl)) slovenian[name] = merged(dashboardSl[name], ownSl[name]!);

const framework = createFrameworkI18n<LazyNamespace>({
  storageKey: "tl.dashboard-prototype",
  eager: eagerCatalogs,
  lazy: lazyCatalogs,
  languages: {
    "sl-SI": {
      ...slovenian,
      ...identityTranslations["sl-SI"],
      ...partiesTranslations["sl-SI"],
    },
  },
  onMissingKey: (key) => {
    if (import.meta.env.DEV) {
      console.warn(`[i18n] missing key: ${key}`);
    }
  },
});

export const NAMESPACES = framework.namespaces;
export const { loadNamespaces, changeLanguage } = framework;
export const initI18n = (deploymentDefault: string) => framework.init(deploymentDefault);

export default framework.i18n;
