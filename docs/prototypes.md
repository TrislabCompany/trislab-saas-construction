# The UI prototypes

Where the look and the way of working of Construction are decided, on example data, before the real screens exist. They are step 1.1.5 of the product's roadmap; the approved design then moves into the real apps (step 1.1.6) and the prototypes go. They are temporary and ship nowhere.

| Prototype | For | Port (`ports.json`) | Folder |
| --- | --- | --- | --- |
| Dashboard | The firm's staff: projects, quotes, hours, the site diary | `app_prototype`, 20226 | `clients/dashboard-prototype` |

## What a prototype is, and is not

- It is a React app on the same stack as `clients/dashboard` (Vite, Tailwind v4, `@trislabcompany/framework-ui`), with **no API, no BFF, no sign-in and no token**. Its data is typed example data in `src/mocks/`, shaped like what the planned contracts will carry. Nothing is saved.
- It follows the rules of a real app, so a move is a copy and not a rewrite: every text in English and Slovenian, every colour in `src/styles/theme.css` (`framework-ui-check-colors`), the components of `framework-ui` where they exist, the same lint.
- It is not a feature. `docs/product/README.md` does not change for it, and no screen in it is a promise: a screen becomes real in the step that builds its backend.

## Run it

```bash
cd clients/dashboard-prototype
npm install          # needs PACKAGES_TOKEN, as for the real apps (docs/getting-started.md)
npm run dev          # http://localhost:20226
npm run e2e:serve    # the built app, for the browser tests
```

`?culture=sl-SI` opens it in Slovenian. The light and dark scheme is the button at the foot of the rail (the top bar on a phone).

## The checks

`bash scripts/test-clients.sh dashboard-prototype` runs lint, the colour check, the catalog check and the Playwright tests. The tests open every screen in both languages, in light and dark, on a desktop and a phone, and fail on any WCAG 2.1 AA violation that axe finds. `scripts/affected-tests.mjs` runs them when a file in the prototype changes.

## The design in short

The decisions live in `src/styles/theme.css`, the one file that moves into the real apps:

- **Colour:** plaster, graphite and concrete for the surfaces; plumb teal for the one main action of a screen; **tape yellow as a highlighter**, used only for "look at this line" (a line the product is unsure of). A status is never colour alone: an icon and words say the same.
- **Type:** Barlow for text and Barlow Semi Condensed for headings and figures, self-hosted. Figures are tabular and right-aligned.
- **Shape:** small corners, sentence case, no grid of cards. Phone first: a bottom bar of five places and touch targets of at least 44 px; on a desktop the bar becomes a rail.

- **Touch:** every control is at least 44 px tall. `framework-ui`'s buttons are 32 to 40 px, so the prototype adds `min-h-11`; a candidate for the framework (a touch size), to be decided when the design moves into the real apps.
- **One colour outside `theme.css`:** the `theme-color` meta tag in `index.html` (the browser bar on a phone) holds the primary colour's hex, because a static tag cannot read a variable and the colour check scans `src` only. Keep it equal to `--primary` in `theme.css`.

## Removing a prototype

When step 1.1.6 has taken the approved design into the apps, delete the folder, its row above, its port in `ports.json`, `scripts/ports.mjs` and `docs/local-ports.md`, and its part in `scripts/affected-tests.mjs`.
