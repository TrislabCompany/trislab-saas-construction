import { createFrameworkI18n, namespacesFromGlob, type Catalog } from "@trislabcompany/framework-ui";
import enCommon from "@/locales/en-US/common.json";

// The same set-up as clients/dashboard: en-US the terminal fallback, one lazy chunk per namespace and language, the
// choice kept in localStorage, the document's `lang` kept in step. No translation overrides: a prototype has no API.
const eagerCatalogs = {
  common: enCommon,
} satisfies Record<string, Catalog>;

const lazyCatalogs = {
  projects: () => import("@/locales/en-US/projects.json"),
  review: () => import("@/locales/en-US/review.json"),
} satisfies Record<string, () => Promise<{ default: Catalog }>>;

export type LazyNamespace = keyof typeof lazyCatalogs;

// What src/i18next.d.ts checks every t() key against.
export type Catalogs = typeof eagerCatalogs & {
  [K in LazyNamespace]: Awaited<ReturnType<(typeof lazyCatalogs)[K]>>["default"];
};

const framework = createFrameworkI18n<LazyNamespace>({
  storageKey: "tl.dashboard-prototype",
  eager: eagerCatalogs,
  lazy: lazyCatalogs,
  languages: {
    "sl-SI": { ...namespacesFromGlob(import.meta.glob("./locales/sl-SI/*.json")) },
  },
  onMissingKey: (key) => {
    if (import.meta.env.DEV) {
      console.warn(`[i18n] missing key: ${key}`);
    }
  },
});

export const { loadNamespaces, changeLanguage } = framework;
export const initI18n = (deploymentDefault: string) => framework.init(deploymentDefault);

export default framework.i18n;
