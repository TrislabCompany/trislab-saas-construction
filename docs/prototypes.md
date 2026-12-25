# The UI prototypes

Where the look and the way of working of Construction are decided, on example data, before the real screens exist. They are step 1.1.5 of the product's roadmap; the approved design then moves into the real apps (step 1.1.6) and the prototypes go. They are temporary and ship nowhere.

| Prototype | For | Port (`ports.json`) | Folder |
| --- | --- | --- | --- |
| Dashboard | The firm's staff: projects, quotes, price list, hours, the site diary, and the dashboard's own profile, settings and notifications | `app_prototype`, 20226 | `clients/dashboard-prototype` |

## What a prototype is, and is not

- **It is the real dashboard with a few files laid over it.** `clients/dashboard-prototype` holds only what Construction adds or changes. Everything else (the shell with its sidebar, top bar, search, bell and profile menu, the sign-in pages, the settings pages for profile, security and appearance, the components, the translations) is read from `clients/dashboard/src` in place, never copied. What you see is what the real dashboard will be, and when the dashboard changes the prototype follows.
- **How the overlay works.** The overlay of `@trislabcompany/framework-ui-prototype`, the framework's prototype tool ([its README](https://github.com/TrislabCompany/tl-framework/blob/main/packages/framework-ui-prototype/README.md)), set up in `vite.config.ts`, resolves `@/x` to the prototype's `src/x` when that file exists, and to `clients/dashboard/src/x` otherwise. A file of the dashboard that imports a file the prototype also has (by a relative path) gets the prototype's. `tsconfig.app.json` has the same two paths for the type check.
- **The files laid over the dashboard:** `src/components/layout/nav-data.ts` (the navigation), `src/routes.tsx` (the routes), the shell (`src/components/layout/`: side menu, top bar, the bar at the bottom of a phone, the "Add" sheet), the settings pages (`src/pages/settings/`), the sign-in frame and demo picker (`src/components/auth/`), the list parts of the dashboard (`src/components/list/`), the dialog (`src/components/ui/dialog.tsx`), the tenant's look (`src/components/theme/`), and the silent realtime and SSE providers. The sign-in and sign-out texts are the dashboard's with the prototype's `auth.json` and `common.json` laid over. A new file laid over the dashboard shows only after the dev server restarts. Everything else is new: `src/pages/` (one folder per module), `src/components/` (with `form-kit.tsx` for the form pages and `list-kit` for the lists), `src/mocks/` (one example-data file per module), `src/locales/` and `src/styles/theme.css`.
- **What comes from the tool.** The overlay, the port, the pieces of the mock API (answers, pages, the `fetch` wrapper, file uploads), the bus of `src/mocks/bus.ts`, and the parts of forms and lists that look the same everywhere (the form page, sections, chips, search and filter bar, empty state, pager). `form-kit.tsx` and `list-kit.tsx` hand those on and add what is Construction's own: the fields with their stop sign, the zebra list and its rows. `src/components/prototype-kit.tsx` gives the tool the texts in all six languages and the rows per page.
- **No backend.** `src/prototype/mock-api.ts` answers the dashboard's own calls (`/bff/*`, `/api/v1/identity/*`, notifications and so on) in the browser, with a short delay. Any e-mail and password sign in. Anything it does not know answers 404 ("is not part of the prototype"). The construction data lives in the module files of `src/mocks/`, in memory: **every button works, and a reload starts the example over**.
- **The example data is invented.** The firms, clients, addresses and prices are made up, and (like the sample file names) are in Slovenian in every language: they stand for what a firm types in, which is not translated.
- **It follows the rules of a real app**, so the move is a copy and not a rewrite: every text in all six languages, every colour in `src/styles/theme.css` (`framework-ui-check-colors`), the components of `framework-ui` where they exist, the same lint.
- It is not a feature. `docs/product/README.md` does not change for it, and no screen in it is a promise: a screen becomes real in the step that builds its backend.

## Menu and modules

The menu is the whole product on one page, grouped by the business module a page belongs to. **Every address is `base url / module / feature`** (`/crm/customers`, `/construction/sites/:id`, `/assets/fleet`), and a form is a page under it (`/new`, `/:id/edit`), never a dialog. A page that is planned and not built opens a "not built yet" page that says what it will do (`planned: true` in `nav-data.ts`). Settings is not in the menu: it is in the profile menu of the top bar, the one place for it. The Overview is the dashboard.

| Module | Features (routes) | Plan (`mvp.md`) | Mock store |
| --- | --- | --- | --- |
| Overview | `/overview` (quick actions, four figures that link to their pages, what needs a look, tasks, the month's money, the team today, the sites in progress) | owner's dashboard (F29) | reads the others' hooks |
| **Customers** (the module `crm`; "Stranke" in Slovenian) | `/crm/overview`, `/crm/customers`, `/crm/merchants` (the dealers the firm buys from: warehouses, files, a chat with each; orders and trips of Construction refer to them by `MerchantRef`), `/crm/contracts` (works, supply, subcontract and framework contracts: send, sign, documents), `/crm/enquiries` (a won enquiry makes the customer and a project) | customers (F4), pipeline (F30), contracts (F39) | `mocks/crm.ts` |
| **Quotes** | `/quotes/overview`, `/quotes/projects` (bill check, quote, files, investor chat), `/quotes/prices` | price list (F1), quote (F2, F3) | `mocks/store.ts` |
| **Construction** | `/construction/overview`, `sites` (overview with expected and received income and the costs, files, three chats), `diary` (photos), `deliveries` (delivery notes, paid or not), `defects`, `extras` (extra works: priced, approved by the investor, billed), `measurements` (certified measures make a draft invoice), `tasks` (for a person, a site or everyone; also on the site and person pages), and the diary's cover sheet, part of the diary, at `diary/intro?site=` (sections 1-4, printable) | site and log (F7), handover and defects (F8), measured quantities (F23), tasks (F35) | `mocks/construction.ts` |
| **Schedule** | `/schedule/overview`, `/schedule/planner`: a tree of sites and phases with collapsible lanes, progress, people, shaded holidays, closures and weekends, approved leave, and a flag where a person is on two sites or on leave; a bar is dragged (or moved with the arrow keys) to change its start, the end follows the phases. `/schedule/calendar`: public holidays (computed for Slovenia) and the firm's collective closures | schedule (F33), company calendar (F36) | `mocks/schedule.ts` |
| **HRM** | `/hrm/overview`, `employees`, `subcontractors`, `students` (work visa and other dates with reminders, own files), `hours`, `timesheets` (hours of the whole firm), `leave` (requests, approval, balances), `payroll` (hours times rate plus paid leave, CSV; an overview, not payslips), `forms` (new employee, student, safety, equipment, other: draft, sign, print), `announcements`, `chat` | employee records (F27), hours (F7), announcements (F28), chat (F24), leave and pay (F37), forms (F38) | `mocks/hrm.ts`, `mocks/chat.ts`, `mocks/leave.ts`, `mocks/forms.ts` |
| **Assets** | `/assets/overview`, `/assets/fleet` (registration, vignette), `/assets/tools` (where each tool is, with its trail); an asset keeps its documents (insurance policy, mechanic's certificate, inspection report) | fleet (F26), tools (F34), asset documents (F40) | `mocks/assets.ts` |
| **Finance** | `/finance/overview`, `invoices`, `cashflow` (income = paid invoices, expenses = paid delivery notes, by year, quarter, month, week), `balance-sheet` | invoices (F12, F25), D-54 | `mocks/finance.ts` |

Tasks (`mocks/tasks.ts`), the company calendar (`mocks/calendar.ts`), leave and pay rates (`mocks/leave.ts`), HR forms (`mocks/forms.ts`) and customer contracts (`mocks/agreements.ts`) are modules of their own and follow people, sites and customers by their events.

Files (`mocks/files.ts`, `FilesPanel`) hang on nine levels: person, site (the project's files live there too), diary entry, company, asset, contract, order and merchant; chat (`mocks/chat.ts`, `ChatTabs`) is a row of tabs, one conversation each: the crew of a site (site lead, owners and workers), the owners' and investor's chat (the owners group), one per merchant, and any chat a person opens with the "New chat" tab and fills with workers or merchant contacts, and, in a chat about a site, with that site's investor and the partners given that site. A person writes only in their own name. Neither is a framework module yet: the framework has no chat, announcements or attachment-by-level module, so both are candidates for `tl-framework`. Dates that run out (a work visa, a registration, a vignette) use `lib/expiry.ts` with their own reminders; the real product sends them through the Notifications module.

### Module links: a module keeps what it needs, not everything

Each module has its own mock file and one day its own service. The only things modules share are `src/mocks/contracts.ts` (the small snapshot types and the events), `src/mocks/bus.ts` (`publish` / `on`, standing for the Outbox), the helpers `util.ts` (dates, ids, and the signed-in worker) and `settings.ts`, and, for the example data only, `scenario.ts` (below; it reads the public holidays of `calendar.ts` to date its seed on working days). A module's own helper files (such as `review.ts` of Quotes) are its own. A module that needs data of another stores **the id and a snapshot of only the fields it needs**, and follows the other module by its events; it never reads the other's store. A page may compose several modules, because a page is the app, not a module. The `module-link` skill says how to add a link.

| Provider | Consumer | What the consumer keeps | Event |
| --- | --- | --- | --- |
| CRM | Quotes, Construction, Finance | `CustomerRef`: id, name, address, e-mail | `customer.changed` |
| Quotes | Construction (a todo site is made), Finance (billable quote) | `QuoteRef`: project id and name, total | `quote.accepted` |
| Construction | Quotes (accepted → building) | project id | `site.started` |
| Finance | Quotes (→ invoiced) | project id, invoice id | `invoice.created` |
| HRM | Construction, Assets, Schedule | `WorkerRef`: id, name, kind (employee, subcontractor, student) | `worker.changed` |
| Assets | Construction, Schedule | `AssetRef`: id, name, kind | `asset.changed` |
| Construction | HRM, Assets, Schedule | `SiteRef`: id, name | `site.changed` |
| Construction diary | HRM | the hours of the people on site, per day | `diary.saved`, `diary.deleted` |
| Finance | Construction (site income) | invoice id, number, net, paid on | `invoice.paid` |
| Construction | Finance (expense), and a draft invoice from measures | delivery id, supplier, net, paid on; the certified net | `delivery.paid`, `measurements.certified` |
| CRM | Quotes (a project is started) | enquiry id, title, customer | `enquiry.won` |
| Schedule | Construction | site id, start, end | `schedule.changed` |
| Extra works (approved) | Construction (the site's end moves) | site id, days | `extra.approved` |
| Extra works (billed) | Finance (a draft invoice), and back | extra id, project, customer, title, net; then the invoice id | `extra.billed`, `extra.invoiced` |

Hours reach HRM from the diary, from the planner, or are typed in by hand (`source` on each entry), and a worker's page shows all of them.

### The demo story: one cast for every module

The prototype is shown to customers, so its example data has to tell one story that agrees with itself. `src/mocks/scenario.ts` is that story: a small Slovenian builder, *Kranjc Gradnje d.o.o.*, with five employees, two subcontractors and two students, and seven customers. Four jobs show every stage (Horvat finished and paid, Novak handed over with defects left, Mlinska under way, Krušnik starting in two weeks) and three quotes are still on the way (Zupan, Kovač, Dolina). Every module builds its own seed from this file, and nothing else reads it, so the numbers cannot drift apart:

- the lines of an accepted quote are the contract amount, the book of measured quantities (at the price the client pays, margin included), the invoices (a part of the quote each) and the expenses against its site;
- the planner's steps give each site its first and last day, and each person the hours of the days they were planned for; where a diary entry exists, its crew is the hours instead, and a day of approved leave has none;
- a paid delivery note is the same expense in Construction and in Finance, and a paid invoice is the same income in Finance and on the site's balance;
- a task, a defect, an expiring date or a message always belongs to a person, a site or a vehicle of the story, and says something the other modules agree with (the missing pallets of a delivery note, the scaffolding inspection that is due, the registration that runs out).

The example text is Slovenian in every language, because it is the data of a Slovenian firm; the screens around it are translated. Dates are relative to today, so the story always reads as "now". The real modules hold their own data, so `scenario.ts` is a prototype file and goes away with the prototype (step 1.1.6 moves the screens, not the seed).

### People, groups and permissions: sign in as anyone

The prototype has real sign-in, with the people of the story. The sign-in page lists them ("Sign in with a demo account"); every account has the same public demo password (`DEMO_PASSWORD` in `src/prototype/access.ts`), so a person can also type an e-mail and the password. What a person sees follows their permissions:

- **The permissions are fixed in the code and form a tree** (`src/lib/permissions.ts`): module > feature (a menu page) > component (a part of a page) > access type (read or write; write includes read). For example Quotes > Projects and quotes > Prices and amounts. Nobody adds or changes a permission; a **role** is a list of them, a **group** is given roles, a person holds what their groups' roles (and any role given to them) give, on top of what every member has. The menu, the route guards and the command palette read the same gates (`nav-data.ts`), so a typed address never opens a page the menu hides. `View` and `Manage` of a module (`Permissions.Quotes.View`) are not given: they are derived (any permission of the module; write of its setup).
- **Read without write.** A person who may read a feature and not write it sees the page (without a note) with the buttons that change something (the primary and the danger buttons, a form's save) switched off (`src/components/page-frame.tsx`; the chat is exempt, every member may chat); search, filters and links still work. This is a screen-level guard: the real app's endpoints enforce write.
- **A component has its own permission.** The amounts of a quote (`useFormat().price`) show as dots to a person without Prices and amounts; the site foreman role has the quote and not its prices, the owner has both.
- **Roles are made by the owner.** *Roles and permissions* is the product's own page (`src/pages/access/`): any number of roles, each with a name and a description, and a tree of the permissions with modules and features that fold open (*Expand all* / *Collapse all*). A box on a module chooses everything in it, a box on a feature only the feature, a part of a page has its own. The owner's role is built in and cannot be changed or deleted.
- **The owner's menu section is *Running the firm*** (Poslovanje): Users, Groups and Roles (the framework's Identity pages, `src/prototype/mock-identity.ts` answers their calls), **Event log** and **Data protection**. Each item is a permission of its own, so a role can give one and not the rest.
- **Event log (audit).** `src/prototype/audit.ts` keeps who did what and when: every sign-in and sign-out, every change of people, groups, roles and permissions, every save in a module (`src/prototype/activity.ts` watches the one store all mock modules use), and every opening of a page that shows personal data (the features marked `personal` in the tree). Lines cannot be edited or deleted; the page filters by kind, person and period and exports a CSV. The lines before today are invented.
- **To replace when this moves into the real app (step 1.1.6):** the permission checks of `page-frame.tsx` and `use-format.ts` (the real endpoints enforce read and write and hide a component's data), `activity.ts` and `audit.ts` (the event log is written by the server, in a framework or product module, never by the browser), and `privacy.ts` (requests and exports are server work). The tree in `permissions.ts`, the role pages and the three new pages are the design to keep.
- **Data protection (GDPR).** `src/mocks/privacy.ts`: the categories of personal data the firm holds and for how long, who may read each personal-data page (computed from the roles), requests of the people the firm holds data about (their data as a file, or erasure; answered within a month) and a way into the log filtered to personal data. The categories and periods are examples the firm sets for itself.
- **A new user can sign in.** *Invite user* adds the person at once (the real product e-mails a link), puts them in the default group, which gives no module, and adds them to the sign-in list. Giving them a role or a group in the administrator's pages changes what their menu shows the next time they sign in.
- The people, roles, groups and the signed-in person are kept in the browser (`localStorage`), so a presentation can invite someone, sign out and come back as them; the example data of the modules is not kept. Signing in as someone else starts the app again on the overview, because "mine" (my hours, my tasks) is read once at start, from the person's HRM worker (`signedInWorker` in `util.ts`). A person with no HRM worker (the accountant, an invited user) sees the site lead's as "mine".

## Extra works and the money of a site

**Extra works** (`mocks/extras.ts`, `pages/construction/extras.tsx`) are what was not in the accepted quote. One goes from a draft (reason, who asked, priced lines, days added to the end) to the investor, who **approves or refuses** it: in the app, or the firm records the name and whether it was a signature or an e-mail. A refusal needs a reason. Then it is done and billed as a draft invoice of its own, which does not count towards the billed share of the quote. An urgent work may be done before the answer, and is billed only after approval. A draft is the firm's alone; the investor never sees it.

**A site's money** (`lib/site-money.ts`): the *expected income* is the accepted quote plus the approved extra works, without VAT; the *income* is what was paid on its invoices; the *expenses* count as soon as they are written down, paid or not: delivery notes, trip orders (0.43 EUR per km and the other costs) and hours up to today times the person's hourly rate. A subcontractor has no rate: their work counts when their delivery note is entered. *Income and expenses* in Finance stays a cash view (paid invoices and paid delivery notes), so it differs from the site's expenses.

## Outside partners: investors, architects, supervisors, and row-level security

The owner invites outside parties (*Running the firm* > *Outside partners*, `/business/external`). Each has a **role** (what they may do) and **grants** (which sites they may see); the role's *row scope* is `assigned` for the three outside roles and `all` for the firm's own. The three roles are **Investor**, **Architect** and **Supervisor**, they are in groups of their own, and all three register defects (`Permissions.Construction.Defects.Write`; the defect carries the reporter's name and kind). The demo has four investors, two architects and two supervisors with overlapping sites, so the sign-in list shows each seeing only theirs.

Which rows a person reaches is decided in **one place**: `src/mocks/row-access.ts`, applied by `createStore(initial, policy)` for every module. A page never filters for security; it reads its module's store, and the store already holds only the person's rows (default deny: a row with no site is not theirs; a write to a row of another site is refused). The research, the backend design (an EF Core named query filter on marker interfaces, then PostgreSQL policies as a second lock) and the risks are in [row-level-security.md](row-level-security.md). A new module gets row-level security by giving its store a `policy`; `tests/external.spec.ts` walks each role.

## Orders, trips, merchants and engineers

Construction gained four features (the merchants live in the module Customers, at `/crm/merchants`, with the permission `Permissions.Crm.Merchants.*`: a dealer is the other side of the relation from a customer, and the contact, warehouse, file and chat parts are the same). **Orders** (`mocks/orders.ts`) are what a site must get ("5 bags of cement"), with a status of open, in progress or done and uploaded photos and delivery notes. **Trips** (`mocks/trips.ts`) send one or more workers with a vehicle to a contract **merchant** (`mocks/merchants.ts`); a merchant has files, a chat and warehouses, each with a location, so `lib/geo.ts` can estimate the road from the warehouse to the site. The distances are approximate (a small gazetteer of towns, straight line times 1.3), not a routing service. **Engineers** (`mocks/engineers.ts`) is a search of authorised engineers, used to fill in the diary's cover sheet and the site; the register is invented example data shaped like the public directory of the Slovenian Chamber of Engineers, and the real product reads the real directory. Each keeps only an id and a snapshot of the others, as the module-link rules say.

## Permissions on a component

A permission reaches down to a component of a feature, not only to the feature: `crm.customers.finance`, `crm.contracts.amounts`, `construction.sites.finance`, `construction.deliveries.amounts`, `construction.measurements.amounts`, `construction.extras.amounts`, `finance.invoices.amounts`, `finance.cashflow.amounts`, `finance.balance-sheet.amounts` and `hrm.employees.rate` hold the money; `hrm.*.documents` holds a person's papers; `hrm.{hours,leave,forms}.everyone` lets a person see other people's records. Without the component an amount shows as dots, and without `everyone` a person sees only their own hours, leave and forms. The owner has all of them; the site lead has the construction money; the office has the rest. A menu entry, a link or a button the person cannot open is not shown (`GLink`, `useCanOpen`); a page opened by its address anyway shows "You cannot open this page" and writes an `accessDenied` line to the audit log (filter "Denied").

## Paging

Every list and table shows 10 rows, 5 on a phone (`lib/page-size.ts`, `Pager`, `usePaged`); each person sets both numbers in Settings > Appearance. A search narrows the list before it pages.

## Scrolling

The shell is `h-dvh overflow-clip` and only `main` scrolls; opening a page scrolls `main` back to the top.

## Setup of each module

Every module has its own **Setup** page (`/<module>/settings`, the last item of its menu section) that says which rules and defaults its features follow. The page and the list of settings are one thing: `src/mocks/settings.ts` holds the list per module, `pages/setup.tsx` draws it, so a feature that gains a setting gains its row without a new page. In the product each module keeps its own settings, for the whole tenant, with an audit trail; the owner and a role given the right change them.

A setting is on the list only if a feature reads it. A setting nothing reads is a dead switch, and a test would not notice.

Which pages and blocks a person sees is **not** a setting: it follows their permissions (a page without permission leaves the menu, a block without it is not drawn). There are no page or block switches and no "turned off" page.

| Module | Rules and defaults (what reads each) |
| --- | --- |
| Customers | kind of a new contract (the contract form) |
| Quotes | how long a new quote is valid (a new quote version) |
| Construction | a new task is due in N days (the task form) |
| Schedule | the scale the planner opens in; warn about conflicts (the planner) |
| HRM | hours in a working day (the pay overview); leave days a year of a new employee (the person form); leave needs approval (a new request is approved at once when off) |
| Assets | first reminder before a date runs out: 30, 14 or 7 days (a new date) |
| Finance | a new invoice is due in N days and bills N % (the invoice form) |

Considered and left out until a feature reads them: week start, currency and VAT (a country's rule pack, not a setting), numbering of invoices and quotes, notification channels per module (the person's own Settings, Notifications, decides those), roles and permissions (the identity module).

## Dialogs

A dialog is for a short question or a preview, never for a form (a form is a page). `components/ui/dialog.tsx` overrides the dashboard's file with the same exports, so every dialog picks the look up. Three bands share one left edge: the header (an optional icon tile for the kind of dialog, the title, one line of help), the body (`DialogBody`: the fields, always inside it) and the footer (the answers on a tinted strip, Cancel first and the main answer last). On a phone a dialog is a sheet on the bottom edge with the main answer on top, so the thumb reaches it.

## One list, one look

Projects, the price list and the diary are made of the same parts in `src/components/list-kit.tsx`: `ListToolbar` (search, filter chips and the page's own controls), `DataList` and `DataRow` (title, badge, meta, figure at the end, actions, a free body), `EmptyState` and `RowAction`. A page decides what a row says, never how it looks; the lists to come (clients, quotes, employees, invoices) use the same parts. They follow the person's settings with no code in a page: the density (Settings, Appearance) sets `--control-h` and `--list-row-py` on the root (`theme.css`), and the scheme and language are the app's. A test (`flows.spec.ts`) checks that compact density shrinks all three lists. Rows are parted by a thin line, on a phone and on a desk; a table becomes rows on a phone (`data-table.tsx`).

## Size of text and controls

Construction is used by a foreman on a phone, in gloves and sunlight, so the whole app, its shell included, has 16 px text and 48 px controls. **Compact** (40 px, tighter rows) is a switch in Settings, Appearance, for the person at a desk; it is one choice per person, not per page.

## Appearance and branding

Appearance keeps what is a person's own choice (light, dark or system; text size; contrast; density; rows per page; reduced motion) and drops accent colour and font (`APPEARANCE_CHOICES` in `nav-data.ts`): the colour and the type are the product's identity, and a person picking another accent or one of nine fonts would change Construction into something else, and break the contrast the theme is checked for. The company's own look is the tenant's, through Settings, Branding: the name and logo at the top of the sidebar, one colour, a font (or the firm's own font file) and the corners ([design-system.md](design-system.md)). The sidebar's name is the tenant's own, and "Construction" until it sets one (`PRODUCT_BRAND`). Logo and photo are uploaded through the Files module's three steps (the mock plays them in the browser and keeps the photo and the branding after a reload).

**Changes to the real `clients/dashboard`** that this prototype needed, made there and not as copies: `SidebarBrand` (the brand row reads the tenant's theme), `displayName` in the theme's brand assets (the API's theme needs the field, a `tl-framework` follow-up), logo upload instead of a URL field in Branding, the `APPEARANCE_CHOICES` and `PRODUCT_BRAND` settings in `nav-data.ts`, and `inert` on a closed menu section (its links took focus while hidden), and the route error page, whose message can be selected and copied with a "Copy the error" button (an error such as a failed dynamic import is then easy to report; in the prototype it is usually a stale Vite cache, fixed by restarting the dev server or `npm ci`).

**Screens are written to be copied.** A screen is added with the `add-screen` skill: a page under `/<module>/<feature>`, a form as a page (`FormPage`), a list from the list kit, phone first (44 px targets, no sideways scroll at 320 px), data from its module's mock file only. Dialogs stay for confirmations only (`ConfirmDialog`), and for the quote's "send" and "preview" steps. Once approved, the same file is created in the real client app and only the mock hook becomes an API call.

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

`?culture=sl-SI` opens it in Slovenian (also `sr-Latn-RS`, `hr-HR`, `en-US`, `it-IT`, `de-DE`). The installable app needs a build: `npm run build`, then `npx vite preview`. The theme and the language are in the profile menu of the top bar.

## The checks

`bash scripts/test-clients.sh dashboard-prototype` runs lint, the colour check, the catalog check and the Playwright tests. `tests/flows.spec.ts` walks the flows (a project from the first file through the customer, the site and the invoice, a renamed customer following into the projects, the diary giving hours to HRM, the price list, hours, defects, the planner views, the balance sheet, notifications, profile, sign out, language). A reload starts the mock data over, so a flow that changes data moves through the menu. `tests/screens.spec.ts` opens every screen in English and Slovenian, in light and dark, on a desktop and a phone, and fails on any WCAG 2.1 AA violation that axe finds. `design-system.spec.ts`, `languages.spec.ts` and `pwa.spec.ts` check the promises of [design-system.md](design-system.md). `scripts/affected-tests.mjs` runs them when a file in the prototype or in `clients/dashboard` changes.

Two things to know when you run Playwright by hand: the root `tsconfig.json` must not reference `tsconfig.app.json` (the `build` script names it itself), because the app's `*` path mapping would otherwise make Playwright load the wrong build of `@playwright/test`, and a plain `npx playwright test`, as `scripts/test-clients.sh` runs it, would fail; and set `E2E_PORT` to run the tests next to a dev server on 20226.

The axe test leaves out one finding of the real dashboard's shell that is not Construction's: the roles in the bell's menu. It is a fix for the dashboard (template), not for the prototype.

## The design in short

[design-system.md](design-system.md) is the whole of it: the signs, the tokens, the parts, the languages, the tenant's look and the installed app. In short:

- **Colour:** white surfaces and thin lines; signal blue for the one main action of a screen; the colours of safety signs for a status, always with a shape and a word.
- **Type:** Atkinson Hyperlegible Next, self-hosted, for everything. Figures are tabular and right-aligned.
- **One colour outside `theme.css`:** the `theme-color` meta tag in `index.html` (the browser bar on a phone) holds the hex of the page's background, because a static tag cannot read a variable and the colour check scans `src` only. Keep it equal to `--background` in `theme.css`.

## Moving to the real dashboard (step 1.1.6)

1. The look moves as [design-system.md](design-system.md), "Moving it", says: `theme.css`, `components.css`, the font and the files of the installed app.
2. The pages, components, `mocks/store.ts` (replaced by the real API modules as each backend step lands), locales and tests move into `clients/dashboard/src/`; the laid-over files (`nav-data.ts`, `routes.tsx`, the notifications settings page) replace the dashboard's.
3. A change to `framework-ui` (a touch size, a select, a number field) is a `tl-framework` pull request first.

## Removing a prototype

When step 1.1.6 has taken the approved design into the apps, delete the folder, its row above, its port in `ports.json`, `scripts/ports.mjs` and `docs/local-ports.md`, and its part in `scripts/affected-tests.mjs`.
