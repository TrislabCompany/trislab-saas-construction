/**
 * The fonts the theme provider knows, and the density setting.
 *
 * Fonts are applied by setting `--font-sans` on :root; styles/theme.css wins over it.
 */

export type FontOption = {
  id: string;
  label: string;
  description: string;
  /** CSS font-family value applied to --font-sans. */
  family: string;
  /** Sample shown on the swatch card. */
  sample?: string;
};

const SHARED_FALLBACKS =
  "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export const fonts: FontOption[] = [
  {
    id: "inter",
    label: "Inter",
    description: "The Trislab font. Default.",
    family: `"Inter Variable", "Inter Fallback", ${SHARED_FALLBACKS}`,
  },
  {
    id: "geist",
    label: "Geist",
    description: "Designed for screens.",
    family: `'Geist', ${SHARED_FALLBACKS}`,
  },
  {
    id: "inter-tight",
    label: "Inter Tight",
    description: "Tighter modern Inter.",
    family: `'Inter Tight', ${SHARED_FALLBACKS}`,
  },
  {
    id: "dm-sans",
    label: "DM Sans",
    description: "Geometric, friendly.",
    family: `'DM Sans', ${SHARED_FALLBACKS}`,
  },
  {
    id: "ibm-plex",
    label: "IBM Plex Sans",
    description: "Editorial grotesque.",
    family: `'IBM Plex Sans', ${SHARED_FALLBACKS}`,
  },
  {
    id: "manrope",
    label: "Manrope",
    description: "Warm, geometric.",
    family: `'Manrope', ${SHARED_FALLBACKS}`,
  },
  {
    id: "plus-jakarta",
    label: "Plus Jakarta Sans",
    description: "Modern, lightly geometric.",
    family: `'Plus Jakarta Sans', ${SHARED_FALLBACKS}`,
  },
  {
    id: "outfit",
    label: "Outfit",
    description: "Confident geometric sans.",
    family: `'Outfit', ${SHARED_FALLBACKS}`,
  },
  {
    id: "sora",
    label: "Sora",
    description: "Distinctive, contemporary.",
    family: `'Sora', ${SHARED_FALLBACKS}`,
  },
  {
    id: "lexend",
    label: "Lexend",
    description: "Tuned for reading speed.",
    family: `'Lexend', ${SHARED_FALLBACKS}`,
  },
  {
    id: "figtree",
    label: "Figtree",
    description: "Friendly, approachable.",
    family: `'Figtree', ${SHARED_FALLBACKS}`,
  },
  {
    id: "onest",
    label: "Onest",
    description: "Clean, neutral grotesque.",
    family: `'Onest', ${SHARED_FALLBACKS}`,
  },
  {
    id: "roboto-flex",
    label: "Roboto Flex",
    description: "Google's flagship variable.",
    family: `'Roboto Flex', ${SHARED_FALLBACKS}`,
  },
];

export const DEFAULT_FONT = "inter";

export const FONT_STORAGE_KEY = "tl.font";

export type DensityMode = "comfortable" | "compact";
export const DENSITY_STORAGE_KEY = "tl.density";
export const DEFAULT_DENSITY: DensityMode = "comfortable";

// ────────────────────────────────────────────────────────────────────────
// Lazy fonts — Inter, the default, is self-hosted (framework-ui's fonts.css). The
// other selectable families are fetched on demand the first time the user opens the
// Appearance settings (where their swatches need to render correctly).
// Idempotent: a second call is a no-op.
// ────────────────────────────────────────────────────────────────────────

const LAZY_FONTS_HREF =
  "https://fonts.googleapis.com/css2?" +
  [
    "family=DM+Sans:opsz,wght@9..40,100..1000",
    "family=Geist:wght@100..900",
    "family=IBM+Plex+Sans:wght@100;200;300;400;500;600;700",
    "family=Figtree:wght@300..900",
    "family=Inter+Tight:wght@100..900",
    "family=Lexend:wght@100..900",
    "family=Manrope:wght@200..800",
    "family=Onest:wght@100..900",
    "family=Outfit:wght@100..900",
    "family=Plus+Jakarta+Sans:wght@200..800",
    "family=Roboto+Flex:opsz,wght@8..144,100..1000",
    "family=Sora:wght@100..800",
    "display=swap",
  ].join("&");

const LAZY_FONTS_LINK_ID = "tl-lazy-fonts";

export function ensureLazyFontsLoaded(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(LAZY_FONTS_LINK_ID)) return;
  const link = document.createElement("link");
  link.id = LAZY_FONTS_LINK_ID;
  link.rel = "stylesheet";
  link.href = LAZY_FONTS_HREF;
  document.head.appendChild(link);
}
