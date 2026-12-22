# The UI prototypes

Where the look and the way of working of Construction are decided, on example data, before the real screens exist. They are step 1.1.5 of the product's roadmap; the approved design then moves into the real apps (step 1.1.6) and the prototypes go. They are temporary and ship nowhere.

| Prototype | For | Port (`ports.json`) | Folder |
| --- | --- | --- | --- |
| Dashboard | The firm's staff: projects, quotes, price list, hours, the site diary, and the dashboard's own profile, settings and notifications | `app_prototype`, 20226 | `clients/dashboard-prototype` |

## What a prototype is, and is not

- **It is the real dashboard with a few files laid over it.** `clients/dashboard-prototype` holds only what Construction adds or changes. Everything else (the shell with its sidebar, top bar, search, bell and profile menu, the sign-in pages, the settings pages for profile, security and appearance, the components, the translations) is read from `clients/dashboard/src` in place, never copied. What you see is what the real dashboard will be, and when the dashboard changes the prototype follows.
- **How the overlay works.** A Vite plugin in `vite.config.ts` resolves `@/x` to the prototype's `src/x` when that file exists, and to `clients/dashboard/src/x` otherwise. A file of the dashboard that imports a file the prototype also has (by a relative path) gets the prototype's. `tsconfig.app.json` has the same two paths for the type check.
- **The files laid over the dashboard:** `src/components/layout/nav-data.ts` (the navigation), `src/routes.tsx` (the routes), `src/pages/settings/notifications.tsx`, and the silent realtime and SSE providers. Everything else is new: `src/pages/` (projects, project, review, quote, prices, hours, diary), `src/components/`, `src/mocks/store.ts` (the example data and its actions), `src/locales/` and `src/styles/theme.css`.
- **No backend.** `src/prototype/mock-api.ts` answers the dashboard's own calls (`/bff/*`, `/api/v1/identity/*`, notifications and so on) in the browser, with a short delay. Any e-mail and password sign in. Anything it does not know answers 404 ("is not part of the prototype"). The construction data (projects, quotes, prices, hours, diary) is in `src/mocks/store.ts`, in memory: **every button works, and a reload starts the example over**.
- **The example data is invented.** The firms, clients, addresses and prices are made up, and (like the sample file names) are in Slovenian in both languages: they stand for what a firm types in, which is not translated.
- **It follows the rules of a real app**, so the move is a copy and not a rewrite: every text in English and Slovenian, every colour in `src/styles/theme.css` (`framework-ui-check-colors`), the components of `framework-ui` where they exist, the same lint.
- It is not a feature. `docs/product/README.md` does not change for it, and no screen in it is a promise: a screen becomes real in the step that builds its backend.

## Run it

```bash
cd clients/dashboard-prototype
npm install          # needs PACKAGES_TOKEN, as for the real apps (docs/getting-started.md)
npm run dev          # http://localhost:20226, any e-mail and password
```

In Docker, without the AppHost (the prototype has no image of its own):

```bash
docker run --rm -it --name tl-tmp-dashboard-prototype -p 20226:20226 \
  -e PACKAGES_TOKEN -v "$PWD":/work -w /work/clients/dashboard-prototype node:24 \
  sh -c 'npm ci && npm run dev -- --host 0.0.0.0'
```

`?culture=sl-SI` opens it in Slovenian. The theme and the language are in the profile menu of the top bar.

## The checks

`bash scripts/test-clients.sh dashboard-prototype` runs lint, the colour check, the catalog check and the Playwright tests. `tests/flows.spec.ts` walks every flow (a project from the first file to the invoice, the price list, hours, diary, notifications, profile, sign out, language). `tests/screens.spec.ts` opens every screen in both languages, in light and dark, on a desktop and a phone, and fails on any WCAG 2.1 AA violation that axe finds. `scripts/affected-tests.mjs` runs them when a file in the prototype or in `clients/dashboard` changes.

Two things to know when you run Playwright by hand: pass `--tsconfig tsconfig.tests.json` (the `test:e2e` script does), because the app's path mapping would otherwise make Playwright load the wrong build of `@playwright/test`; and set `E2E_PORT` to run the tests next to a dev server on 20226.

The axe test leaves out a few findings of the real dashboard's shell that are not Construction's (the settings tabs' captions at 50 and 60 % opacity, the sidebar caption, the profile menu button's label, the theme swatches, the bell's menu roles). They are listed with their reasons in `tests/screens.spec.ts`; they are fixes for the dashboard (template), not for the prototype.

## The design in short

The decisions live in `src/styles/theme.css`, the one file that moves into the real app, with the small additions in `src/styles/globals.css`:

- **Colour:** plaster, graphite and concrete for the surfaces; plumb teal for the one main action of a screen; **tape yellow as a highlighter**, used only for "look at this line" (a line the product is unsure of). A status is never colour alone: an icon and words say the same.
- **Type:** Barlow for text and Barlow Semi Condensed for headings and figures, self-hosted. Figures are tabular and right-aligned.
- **Touch:** the Construction screens are used on a site, so their controls are at least 44 px tall (`controls.tsx`, `number-input.tsx`, `min-h-11` on buttons). `framework-ui`'s buttons are 32 to 40 px: a touch size, the select, the text area and the number field are candidates for the framework, to be decided when the design moves into the real app.
- **One colour outside `theme.css`:** the `theme-color` meta tag in `index.html` (the browser bar on a phone) holds the primary colour's hex, because a static tag cannot read a variable and the colour check scans `src` only. Keep it equal to `--primary` in `theme.css`.

## Moving to the real dashboard (step 1.1.6)

1. `src/styles/theme.css` and the additions to `globals.css` go to `clients/dashboard/src/styles/`, with the Barlow packages.
2. The pages, components, `mocks/store.ts` (replaced by the real API modules as each backend step lands), locales and tests move into `clients/dashboard/src/`; the laid-over files (`nav-data.ts`, `routes.tsx`, the notifications settings page) replace the dashboard's.
3. A change to `framework-ui` (a touch size, a select, a number field) is a `tl-framework` pull request first.

## Removing a prototype

When step 1.1.6 has taken the approved design into the apps, delete the folder, its row above, its port in `ports.json`, `scripts/ports.mjs` and `docs/local-ports.md`, and its part in `scripts/affected-tests.mjs`.
