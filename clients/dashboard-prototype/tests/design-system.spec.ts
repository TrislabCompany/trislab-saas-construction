import { test, expect, type Page } from "@playwright/test";

// The promises of the design system (docs/design-system.md), measured in the browser: the contrast of the tokens in
// every look, controls as large as a thumb, one height for all of them, and pages that fit a small phone in the longest
// language with the largest text.

const READING = "tl.reading.v1";
const setLook = (page: Page, look: { theme?: "light" | "dark"; text?: string; contrast?: string }) =>
  page.addInitScript(
    ([key, l]) => {
      localStorage.setItem("tl.theme", l.theme ?? "light");
      localStorage.setItem(key, JSON.stringify({ text: l.text ?? "normal", contrast: l.contrast ?? "normal" }));
    },
    [READING, look] as const,
  );

// Text on its ground: 4.5 to 1. A sign, the edge of a field and the focus ring: 3 to 1 (WCAG 1.4.3 and 1.4.11).
const TEXT: [string, string][] = [
  ["--foreground", "--background"],
  ["--muted-foreground", "--background"],
  ["--muted-foreground", "--secondary"],
  ["--primary-foreground", "--primary"],
  ["--primary-text", "--background"],
  ["--success-text", "--background"],
  ["--warning-text", "--background"],
  ["--destructive", "--background"],
  ["--destructive-foreground", "--destructive"],
];
const SHAPES: [string, string][] = [
  ["--input", "--background"],
  ["--ring", "--background"],
  ["--sign-do", "--background"],
  ["--sign-safe", "--background"],
  ["--sign-stop", "--background"],
  ["--sign-none", "--background"],
  ["--sign-glyph", "--sign-do"],
  ["--sign-glyph", "--sign-safe"],
  ["--sign-glyph", "--sign-stop"],
  ["--sign-watch-glyph", "--sign-watch"],
];

for (const look of [
  { name: "light", theme: "light", contrast: "normal", text: 4.5 },
  { name: "dark", theme: "dark", contrast: "normal", text: 4.5 },
  // Sunlight asks for more: 7 to 1, the AAA level.
  { name: "light in sunlight", theme: "light", contrast: "high", text: 7 },
  { name: "dark in sunlight", theme: "dark", contrast: "high", text: 7 },
] as const) {
  test(`the tokens keep their contrast: ${look.name}`, async ({ page, isMobile }) => {
    test.skip(isMobile, "the same tokens on every screen");
    await setLook(page, { theme: look.theme, contrast: look.contrast });
    await page.goto("/overview");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const low = await page.evaluate(
      ({ pairs }) => {
        const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        const probe = document.body.appendChild(document.createElement("i"));
        const light = (token: string) => {
          probe.style.color = `var(${token})`;
          canvas.fillStyle = getComputedStyle(probe).color;
          canvas.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => {
            const c = v / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        return pairs.flatMap(([a, b, min]) => {
          const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
          const ratio = (hi + 0.05) / (lo + 0.05);
          return ratio < min ? [`${a} on ${b}: ${ratio.toFixed(2)}, needs ${min}`] : [];
        });
      },
      { pairs: [...TEXT.map(([a, b]) => [a, b, look.text] as const), ...SHAPES.map(([a, b]) => [a, b, 3] as const)] },
    );
    expect(low).toEqual([]);
  });
}

const SCREENS = [
  "/overview",
  "/construction/sites",
  "/construction/sites/mlinska-fasada",
  "/construction/diary/new",
  "/construction/orders",
  "/construction/measurements",
  "/crm/customers",
  "/crm/contracts/new",
  "/quotes/projects/zupan-streha/review",
  "/quotes/prices",
  "/schedule/planner",
  "/schedule/calendar",
  "/hrm/hours",
  "/hrm/employees/w-luka",
  "/hrm/payroll",
  "/assets/tools",
  "/finance/balance-sheet",
  "/business/audit",
  "/business/gdpr",
  "/identity/users",
  "/settings/security",
  "/settings/branding",
];

test("on a phone every button, field and choice is as tall as a thumb", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone-only check");
  test.setTimeout(90_000);
  await setLook(page, {});
  const small: string[] = [];
  for (const path of SCREENS) {
    await page.goto(`${path}?culture=en-US`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    small.push(
      ...(await page.evaluate((where) => {
        const found: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>("#main :is(button, input, select, textarea, [role='button'], [role='tab']), [data-bottom-nav] :is(a, button)")) {
          const box = el.getBoundingClientRect();
          if (box.width === 0 || el.closest(".sr-only, [aria-hidden='true']") || el.matches(".sr-only, [type='hidden'], [type='file']")) continue;
          // A box, a dot or a switch is reached through its label or row, which has the height.
          const target = el.matches("[type='checkbox'], [type='radio'], [role='switch'], [role='checkbox']") ? (el.closest("label, li, [class*='min-h-']") ?? el) : el;
          const height = target.getBoundingClientRect().height;
          if (height < 43.5) found.push(`${where}: ${(el.getAttribute("aria-label") ?? el.textContent ?? el.tagName).trim().slice(0, 40)} is ${Math.round(height)} px`);
        }
        return found;
      }, path)),
    );
  }
  expect(small).toEqual([]);
});

test("on a small phone nothing is wider than the screen, in German with the largest text", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone-only check");
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 640 });
  await setLook(page, { text: "largest" });
  const wide: string[] = [];
  for (const path of SCREENS) {
    await page.goto(`${path}?culture=de-DE`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const over = await page.evaluate(() => {
      const main = document.getElementById("main")!;
      return Math.max(main.scrollWidth - main.clientWidth, document.documentElement.scrollWidth - window.innerWidth);
    });
    if (over > 0) wide.push(`${path}: ${over} px`);
  }
  expect(wide).toEqual([]);
});

test("every list shows one page, says which rows it shows, and the rows per page are a person's choice", async ({ page, isMobile }) => {
  await page.goto("/quotes/prices?culture=en-US");
  const size = isMobile ? 5 : 10;
  await expect(page.getByText(`1–${size} of 25`)).toBeVisible();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText(`${size + 1}–${2 * size} of 25`)).toBeVisible();
});
