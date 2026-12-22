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

## Menu and modules

The menu is the whole product on one page, grouped by the business module a page belongs to. A page that is planned and not built opens a "not built yet" page that says what it will do (`planned: true` in `nav-data.ts`), so the menu can be judged before the screens exist. Settings is not in the menu: it is in the profile menu of the top bar, the one place for it.

| Module (industry word) | Pages | Plan (`mvp.md`) | Backend unit |
| --- | --- | --- | --- |
| Overview | Overview | owner's dashboard (F29), later | reads the others through their Contracts |
| **CRM** (customer relationship management) | Clients, Enquiries | clients (F4), client pipeline (F30) | `Crm` module on the framework's party: a client is a party with a client profile |
| **Construction** (project, estimating and site management) | Projects, Quotes, Sites, Site diary, Price list, Schedule, Measurements, Fleet and tools | price list (F1), quote (F2, F3), site and log (F7), schedule (F33), measured quantities (F23), fleet (F26, F34) | `Construction` module: projects, quotes, price list, sites, diary |
| **HRM** (human resource management) | Employees, Hours, Announcements, Chat | employee records (F27), working hours (F7), announcements (F28), chat (F24) | `Hrm` module on the party: an employee is a party with an employee profile |
| **Finance** | Invoices | advance, interim and final invoices (F12, F25) | `Invoicing`, on the framework's invoice documents |

A page of one module reads another module's data only through its Contracts: a project holds the `PartyId` of its client and reads the name and address from CRM. This follows the rule of "a party with profiles" in `.claude/rules/architecture.md`. Built pages today: Projects (with its bill check and quote), Site diary, Price list and Hours. Everything else in the table opens the "not built yet" page.

## One list, one look

Projects, the price list and the diary are made of the same parts in `src/components/list-kit.tsx`: `ListToolbar` (search, filter chips and the page's own controls), `DataList` and `DataRow` (title, badge, meta, figure at the end, actions, a free body), `EmptyState` and `RowAction`. A page decides what a row says, never how it looks; the lists to come (clients, quotes, employees, invoices) use the same parts. They follow the person's settings with no code in a page: the density (Settings, Appearance) sets `--control-h` and `--list-row-py` on the root (`theme.css`), and the scheme and language are the app's. A test (`flows.spec.ts`) checks that compact density shrinks all three lists.

## 44 px or 13 px

The dashboard is an operations console for a person at a desk with a mouse: a 13 px text scale and 32 px controls give a screen full of rows and fields. Construction is also used by a foreman on a phone, in gloves and sunlight, so its pages use a 16 px text scale and 44 px touch targets (the size Apple and WCAG 2.5.5 recommend for a thumb). The two are one choice per person, not per page: **comfortable** (44 px) is the default and **compact** (36 px, tighter rows) is a switch in Settings, Appearance, for the person at a desk. The dashboard's own shell (sidebar, top bar, settings) stays on its 13 px scale; if the product wants it larger too, that is a theme change in `theme.css`, not in the pages.

## Appearance and branding

Appearance keeps what is a person's own choice (light, dark or system; density; reduced motion) and drops accent colour and font (`APPEARANCE_CHOICES` in `nav-data.ts`): the colour and the type are the product's identity, and a person picking another accent or one of nine fonts would change Construction into something else, and break the contrast the theme is checked for. The company's own look is the tenant's, through Settings, Branding: the name and logo at the top of the sidebar, and the colours. The sidebar's name is the tenant's own, and "Construction" until it sets one (`PRODUCT_BRAND`). Logo and photo are uploaded through the Files module's three steps (the mock plays them in the browser and keeps the photo and the branding after a reload).

**Changes to the real `clients/dashboard`** that this prototype needed, made there and not as copies: `SidebarBrand` (the brand row reads the tenant's theme), `displayName` in the theme's brand assets (the API's theme needs the field, a `tl-framework` follow-up), logo upload instead of a URL field in Branding, the `APPEARANCE_CHOICES` and `PRODUCT_BRAND` settings in `nav-data.ts`, and `inert` on a closed menu section (its links took focus while hidden).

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
