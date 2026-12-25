# The look of the front ends

Both React apps build on the theme of `@trislabcompany/framework-ui`, in light and dark. `clients/admin` keeps it as it is: dark slate, the orange accent, Inter and a radius of `0.75rem`. `clients/dashboard` overrides it with Construction's look in its `theme.css`: a blue primary, Atkinson Hyperlegible Next and a radius of `0.5rem` ([design-system.md](design-system.md)). The theme is a set of CSS variables with the shadcn names (`--background`, `--foreground`, `--primary`, `--border`, `--ring`, `--radius`, …), listed in the package's README under "Theme". Tailwind's utilities read them (`bg-primary`, `text-muted-foreground`, `border-destructive/30`).

## The files of each app

They are loaded in this order by `src/styles/globals.css`:

| File | What it holds | Ownership |
| --- | --- | --- |
| `@trislabcompany/framework-ui/theme.css`, `fonts.css` | The Trislab theme and Inter, self-hosted | the framework's package |
| `src/styles/starter/theme.css` | The starter's additions on top of it: the shadows, the warm second accent (`--saffron`), the chart grid, two hover surfaces (and, in the admin app, accent palettes). Derived from the theme's variables where it can be | `shared`: a template update merges its changes |
| `src/styles/theme.css` | The product's look: the variables it overrides, under `:root` (light) and `.dark` (dark) | `product`: a template update never changes it |
| `src/styles/globals.css` | Tailwind, the `@theme inline` block that turns the variables into utilities, and the layout. No colour | `shared` |

## Restyling a product

Change `src/styles/theme.css` of each app, and nothing else:

```css
:root { --primary: #2563eb; --primary-foreground: #ffffff; --primary-hover: #1d4ed8; --primary-text: #1d4ed8; --ring: #1d4ed8; }
.dark { --primary: #3b82f6; --primary-foreground: #0f172a; --primary-hover: #60a5fa; --primary-text: #60a5fa; --ring: #60a5fa; }
```

- Keep the contrast of WCAG 2 AA: every `--*-foreground` needs 4.5:1 on its colour, and `--primary-text` and `--muted-foreground` need it on `--background`, `--card` and `--muted`.
- For another font, set `--font-sans` in `theme.css` and remove the `fonts.css` import from `globals.css`.

## On top of the product's look

- **A user of the dashboard** chooses no colour or font, only how the app reads (Settings → Appearance): text size, contrast, light or dark, density and motion.
- **A tenant's branding** (`/api/v1/tenants/theme`): a name, a logo, one colour, a font and the corners, which a tenant's Admins edit in the dashboard (Settings → Branding). The dashboard applies it to the whole app, and works out the other colours so that text stays readable (`lib/tenant-theme.ts`). A firm on the default theme gets Construction's own look. The admin app shows the theme read-only on a tenant's page, because the platform product admin only reads inside a tenant. The default values in the dashboard's `src/api/tenants.ts` are the API's, kept as data.

## The checks

`bash scripts/test-clients.sh` (which `ci / ci` runs for an app a change affects) runs, for each app:

- `framework-ui-check-colors src` fails on a colour written into code: a hex value, a colour function (`rgb(`, `oklch(`, …) or Tailwind's palette (`bg-red-500`, `text-white`), in CSS or a script. A `theme.css` isn't checked. A colour that must stay fixed, such as a palette's swatch or data from the API, gets the comment `raw-color-allowed: <why>` on its line. A colour with transparency is the variable with an opacity, `bg-primary/10` in a class or `color-mix(in oklab, var(--primary) 10%, transparent)` in CSS.
- The Playwright test `tests/settings/appearance.spec.ts` checks the dashboard's reading and appearance settings.
