import type { TenantThemeDto } from "@/api/tenants";

// The look a firm gives its own app: one brand colour, a font and the roundness of the corners (Settings, Branding).
// The firm picks one colour and the app works out the rest, so that no choice can make a text unreadable: the colour on a
// button keeps its hue, the letters on it are black or white, whichever is stronger, and the brand colour used as a text
// or a thin line is darkened (or lightened, in the dark scheme) until it has the contrast WCAG asks for. The signs
// (red, yellow, green, blue) are not the firm's to change: they mean the same in every firm.

/** The API's theme, and the field the API still lacks: a font file of the firm's own (docs/design-system.md). */
export type BrandTheme = TenantThemeDto & { typography: TenantThemeDto["typography"] & { fontUrl?: string | null } };

export const BRAND_FONTS = [
  { id: "Atkinson Hyperlegible Next", family: '"Atkinson Hyperlegible Next Variable"' },
  { id: "Inter", family: '"Inter Variable"' },
  { id: "Barlow", family: '"Barlow"' },
  { id: "system", family: "system-ui" },
] as const;
/** `fontFamily` when the firm uploaded its own file. */
export const OWN_FONT = "own";
export const CORNERS = [
  { id: "square", radius: "2px" },
  { id: "soft", radius: "8px" },
  { id: "round", radius: "16px" },
] as const;

type Rgb = [number, number, number];
export const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value);
const parse = (hex: string): Rgb => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const write = (rgb: Rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: Rgb, b: Rgb) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
};
/** The WCAG contrast of two hex colours, 1 to 21. */
export const contrast = (a: string, b: string) => ratio(parse(a), parse(b));

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];
const mix = (from: Rgb, to: Rgb, share: number) => from.map((c, i) => c + (to[i]! - c) * share) as Rgb;

/** Moves a colour towards black or white, a little at a time, until it is readable on `surface`. */
function readable(colour: Rgb, surface: Rgb, towards: Rgb, wanted: number): Rgb {
  for (let share = 0; share < 1; share += 0.04) {
    const next = mix(colour, towards, share);
    if (ratio(next, surface) >= wanted) return next;
  }
  return towards;
}

/** The tokens of one brand colour, in the light scheme, the dark scheme and in sunlight. */
export function brandTokens(brand: string) {
  const colour = parse(brand);
  const on = (fill: Rgb) => write(ratio(fill, WHITE) >= 4.5 ? WHITE : BLACK);
  // The pale grey behind a chosen row is the darkest light surface, and the raised panel the lightest dark one.
  const paleSurface: Rgb = [230, 236, 240];
  const darkSurface: Rgb = [34, 50, 62];
  const darkFill = readable(colour, darkSurface, WHITE, 4.5);
  const sunny = readable(colour, paleSurface, BLACK, 7);
  return {
    light: { fill: brand, on: on(colour), text: write(readable(colour, paleSurface, BLACK, 4.5)) },
    dark: { fill: write(darkFill), on: on(darkFill), text: write(darkFill) },
    sunlight: { fill: write(sunny), on: write(WHITE), text: write(sunny) },
  };
}

const OWN_FAMILY = "Tenant Font";
// A constructed sheet and the FontFace API, not a <style> element: they work under a policy that forbids inline styles.
let sheet: CSSStyleSheet | null = null;
let ownFont: { url: string; face: FontFace } | null = null;

function loadOwnFont(url: string | null) {
  if (ownFont?.url === url) return;
  if (ownFont) document.fonts.delete(ownFont.face);
  ownFont = null;
  if (!url) return;
  const face = new FontFace(OWN_FAMILY, `url("${url}")`, { weight: "100 900", display: "swap" });
  document.fonts.add(face);
  ownFont = { url, face };
  face.load().catch((error: unknown) => console.warn("[branding] the firm's font file did not load; the product's own font shows.", error));
}

const cornerRadius = (stored: string) => (/^\d{1,2}px$/.test(stored) ? `${Number.parseInt(stored, 10) / 16}rem` : null);

/** Puts the firm's look on the page. The default theme removes it, and theme.css alone decides. */
export function applyTenantTheme(theme: BrandTheme | undefined) {
  // The look is decoration: an answer that lacks a part of it leaves the product's own, never a broken app.
  if (!theme?.typography || !theme.layout || !theme.lightPalette || theme.isDefault) {
    sheet?.replaceSync("");
    loadOwnFont(null);
    return;
  }

  const shared: string[] = [];
  const { fontFamily, fontUrl } = theme.typography;
  const known = BRAND_FONTS.find((f) => f.id === fontFamily);
  // A font file is a data: or a same-origin address, never a text that could close the rule and add another.
  const own = fontFamily === OWN_FONT && fontUrl && /^(data:|\/)[^"'()\\\s]+$/.test(fontUrl) ? fontUrl : null;
  if (known) shared.push(`--tenant-font:${known.family}`);
  else if (own) shared.push(`--tenant-font:"${OWN_FAMILY}"`);
  const radius = cornerRadius(theme.layout.borderRadius);
  if (radius) shared.push(`--tenant-radius:${radius}`);

  loadOwnFont(own);
  const rules = [`:root:root{${shared.join(";")}}`];
  if (isHex(theme.lightPalette.primary)) {
    const tokens = brandTokens(theme.lightPalette.primary);
    const block = (selector: string, t: { fill: string; on: string; text: string }) => `${selector}{--tenant-primary:${t.fill};--tenant-primary-foreground:${t.on};--tenant-primary-text:${t.text}}`;
    rules.push(block(":root:root", tokens.light), block(":root:root.dark", tokens.dark), block(":root:root.contrast-high:not(.dark)", tokens.sunlight));
  }
  if (!sheet) {
    sheet = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }
  sheet.replaceSync(rules.join("\n"));
}
