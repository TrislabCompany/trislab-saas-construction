import { createFrameworkI18n, namespacesFromGlob, type Catalog, type CatalogLoader } from "@trislabcompany/framework-ui";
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

/** The languages of Construction, each in its own words. Serbian is in the Latin script. */
export const LANGUAGES = [
  { tag: "sl-SI", name: "Slovenščina" },
  { tag: "sr-Latn-RS", name: "Srpski" },
  { tag: "hr-HR", name: "Hrvatski" },
  { tag: "en-US", name: "English" },
  { tag: "it-IT", name: "Italiano" },
  { tag: "de-DE", name: "Deutsch" },
] as const;
export type LanguageTag = (typeof LANGUAGES)[number]["tag"];
export const SUPPORTED: readonly LanguageTag[] = LANGUAGES.map((l) => l.tag);

/** `de-AT` is `de-DE` and `sr` or `sr-RS` is Serbian in Latin: the tag with the same language, else the tag as it is. */
const toCanonical = (tag: string): string => SUPPORTED.find((s) => s === tag) ?? SUPPORTED.find((s) => s.split("-")[0] === tag.split("-")[0]?.toLowerCase()) ?? tag;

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
  look: () => import("@/locales/en-US/look.json"),
  crm: () => import("@/locales/en-US/crm.json"),
  construction: () => import("@/locales/en-US/construction.json"),
  procurement: () => import("@/locales/en-US/procurement.json"),
  extras: () => import("@/locales/en-US/extras.json"),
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

type Loaders = Record<string, CatalogLoader>;

/** Two catalogs of one language as one, namespace by namespace: the text of `over` wins. */
function merged(base: Loaders, over: Loaders): Loaders {
  const all: Loaders = { ...base, ...over };
  for (const [name, own] of Object.entries(over)) {
    const under = base[name];
    if (!under) continue;
    all[name] = async () => {
      const [a, b] = await Promise.all([under(), own()]);
      return { default: { ...a.default, ...b.default } };
    };
  }
  return all;
}

// Slovenian: the dashboard's and the packages' own catalogs, and the prototype's over them.
const slovenian = {
  ...merged(namespacesFromGlob(import.meta.glob("../../dashboard/src/locales/sl-SI/*.json")), namespacesFromGlob(import.meta.glob("./locales/sl-SI/*.json"))),
  ...identityTranslations["sl-SI"],
  ...partiesTranslations["sl-SI"],
};

// The other languages: the dashboard and the packages have no catalog in them yet, so `locales-shell` holds the texts of
// the dashboard's shell and settings, and `locales` the prototype's. The pages of module-identity (users, groups,
// security) fall back to English until the package has them (docs/design-system.md, "What the framework needs").
const languages: Record<string, Loaders> = {
  "sl-SI": slovenian,
  "sr-Latn-RS": merged(namespacesFromGlob(import.meta.glob("./locales-shell/sr-Latn-RS/*.json")), namespacesFromGlob(import.meta.glob("./locales/sr-Latn-RS/*.json"))),
  "hr-HR": merged(namespacesFromGlob(import.meta.glob("./locales-shell/hr-HR/*.json")), namespacesFromGlob(import.meta.glob("./locales/hr-HR/*.json"))),
  "it-IT": merged(namespacesFromGlob(import.meta.glob("./locales-shell/it-IT/*.json")), namespacesFromGlob(import.meta.glob("./locales/it-IT/*.json"))),
  "de-DE": merged(namespacesFromGlob(import.meta.glob("./locales-shell/de-DE/*.json")), namespacesFromGlob(import.meta.glob("./locales/de-DE/*.json"))),
};

const framework = createFrameworkI18n<LazyNamespace>({
  storageKey: "tl.dashboard-prototype",
  eager: eagerCatalogs,
  lazy: lazyCatalogs,
  languages,
  onMissingKey: (key) => {
    if (import.meta.env.DEV) {
      console.warn(`[i18n] missing key: ${key}`);
    }
  },
});

// framework-ui 0.21 knows two languages by a constant, and passes it to i18next's `init`. Its loading, fallback and
// switching work for any tag, so only those two options are widened here. It goes away when `createFrameworkI18n` takes
// the product's list of languages.
const instance = framework.i18n;
const init = instance.init.bind(instance) as (options: object) => ReturnType<typeof instance.init>;
instance.init = ((options: { detection?: object }) =>
  init({ ...options, supportedLngs: [...SUPPORTED], detection: { ...options.detection, convertDetectedLanguage: toCanonical } })) as typeof instance.init;

export const NAMESPACES = framework.namespaces;
export const { loadNamespaces, changeLanguage } = framework;
export const initI18n = (deploymentDefault: string) => framework.init(deploymentDefault);

export default instance;
