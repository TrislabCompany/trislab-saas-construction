# Index of the dashboard prototype

A map for AI agents: which files to open, so nobody scans the whole repository.

## How to use this index

1. Find your task or screen below and open only those files.
2. Not listed? Search, then add it here.
3. `node scripts/check-prototype-index.mjs` (from the repository root) fails when a `.ts`, `.tsx` or test file is
   missing here, or a listed path is gone. It does not check the descriptions: correct them when you change a file.

Paths starting with `src/` or `tests/` are relative to this folder.

## Shared functionality belongs in the framework

**Shared functionality must be part of the framework (`tl-framework`), not of this repository.**

1. Look in the framework first (`@trislabcompany/framework-ui`, `module-identity`, `module-parties`,
   `Trislab.Framework.*`, `Trislab.Modules.*`) before writing a component, helper, entity, module or page.
2. Never copy framework code here. A change or fix to it is made in `tl-framework` and arrives as a version bump.
3. If what you need is generic and the framework lacks it, say so: a need a second product has too is a marked
   candidate; at the third, stop and report what could be shared and what moving it affects.

The rules: golden rules 1 and 13 of [AGENTS.md](../../AGENTS.md).

## The repository

| Your task is about | Look in (from the repository root) |
| --- | --- |
| The UI prototype on mock data | `clients/dashboard-prototype/` (this index) |
| The real tenant app, the product admin app | `clients/dashboard/`, `clients/admin/` |
| API host, BFF, migrator, AppHost | `../../src/Host/` |
| Product modules, .NET tests | `../../src/Modules/`, `../../src/Tests/` |
| Scripts, ports | `scripts/README.md`, `ports.json` |
| Docs, product description | `docs/`, `docs/product/` |
| Rules, skills | `.claude/rules/`, `.agents/skills/` |

## The overlay: a file that is not here

The prototype is `clients/dashboard` with some files laid over it. An import of `@/…` takes the file in this folder's
`src` when it exists, else the one in `../dashboard/src` (`vite.config.ts`, `tsconfig.app.json`). So `@/App`, `@/env`, `@/auth/*`, `@/pages/login`, the
profile and API-keys settings, the shell, the theme and the parts below written as `../dashboard/src/…` come from the
dashboard (step 1.1.6 moved them there).

## Where to change what

| Task | Files |
| --- | --- |
| New screen | `src/components/layout/nav-data.ts`, `src/routes.tsx`, the page, its mock, texts, `src/i18n.ts`, tests; skill `add-screen` |
| Menu entry, planned page | `src/components/layout/nav-data.ts`, `src/pages/planned.tsx` |
| Route, guard | `src/routes.tsx` |
| Permission, role | `src/lib/permissions.ts`, `src/prototype/access.ts`, `src/mocks/row-access.ts` |
| Text | `src/locales/<language>/<namespace>.json` (six languages); shell texts in `src/locales-shell/`; `src/i18n.ts` |
| Data of a screen | the module's file in `src/mocks/` |
| Link between modules | `src/mocks/contracts.ts`, `src/mocks/bus.ts`; skill `module-link` |
| Example data of the demo | `src/mocks/scenario.ts` |
| Answer to an `/api` or `/bff` call | `src/prototype/mock-api.ts` |
| Colour, look | `../dashboard/src/styles/theme.css`, `../dashboard/src/styles/components.css` |
| Start of the app | `src/main.tsx` |

## Modules and screens

The "Texts" column is the namespace: the name of the file in `src/locales/<language>/`.

### Overview, setup and other pages

| Route | Page | Mock | Texts |
| --- | --- | --- | --- |
| `/overview` | `src/pages/overview.tsx` | many | `overview` |
| `/<module>/overview` | `src/pages/module-overview.tsx` | many | `overviews` |
| `/<module>/settings` | `src/pages/setup.tsx` | `src/mocks/settings.ts` (`useSettings`) | `setup` |
| sign-in demo accounts | `src/pages/login.demo-accounts.ts`, `src/components/auth/demo-accounts-dialog.tsx` | | `auth` |
| not found | `src/pages/not-found.tsx` | | `common` |

### Quotes (`src/mocks/store.ts`: `useDb`)

| Route | Page | Texts |
| --- | --- | --- |
| `/quotes/projects` | `src/pages/projects.tsx` | `projects` |
| `/quotes/projects/new` | `src/pages/quotes/new-project.tsx` | `projects` |
| `/quotes/projects/:projectId` | `src/pages/project.tsx` | `projects` |
| `…/:projectId/files/new` | `src/pages/quotes/add-file.tsx` | `projects` |
| `…/:projectId/review` (lines in `src/mocks/review.ts`) | `src/pages/review.tsx` | `review` |
| `…/:projectId/quote` | `src/pages/quote.tsx` | `quote` |
| `/quotes/prices` | `src/pages/prices.tsx` | `prices` |
| `/quotes/prices/new`, `/:priceId` | `src/pages/quotes/price-form.tsx` | `prices` |

### CRM

| Route | Page | Mock | Texts |
| --- | --- | --- | --- |
| `/crm/customers` | `src/pages/crm/customers.tsx` | `src/mocks/crm.ts` (`useCrm`) | `crm` |
| `/crm/customers/:customerId` | `src/pages/crm/customer.tsx` | `src/mocks/crm.ts` | `crm` |
| `/crm/customers/new`, `/:customerId/edit` | `src/pages/crm/customer-form.tsx` | `src/mocks/crm.ts` | `crm` |
| `/crm/enquiries` | `src/pages/crm/enquiries.tsx` | `src/mocks/crm.ts` | `crm` |
| `/crm/enquiries/new`, `/:enquiryId` | `src/pages/crm/enquiry-form.tsx` | `src/mocks/crm.ts` | `crm` |
| `/crm/contracts` (list and form) | `src/pages/crm/contracts.tsx` | `src/mocks/agreements.ts` (`useAgreements`) | `crm` |
| `/crm/merchants` (list and form) | `src/pages/crm/merchants.tsx` | `src/mocks/merchants.ts` (`useMerchants`) | `procurement` |

### Construction (`src/mocks/construction.ts`: `useConstruction`, plus the other mock named)

| Route | Page | Other mock | Texts |
| --- | --- | --- | --- |
| `/construction/sites` | `src/pages/construction/sites.tsx` | | `construction` |
| `…/sites/:siteId` | `src/pages/construction/site.tsx` | many | `construction` |
| `…/sites/new`, `/:siteId/edit` | `src/pages/construction/site-form.tsx` | | `construction` |
| `…/sites/:siteId/files` | `src/pages/construction/site-files.tsx` | | `construction` |
| `/construction/diary` | `src/pages/construction/diary.tsx` | | `diary` |
| `…/diary/new`, `/:entryId/edit` | `src/pages/construction/diary-form.tsx` | `src/mocks/files.ts` (`useFiles`) | `diary` |
| `…/diary/intro` | `src/pages/construction/intro-sheet.tsx` | `src/mocks/engineers.ts` | `diary` |
| `/construction/deliveries` | `src/pages/construction/deliveries.tsx` | | `construction` |
| `…/deliveries/new`, `/:deliveryId` | `src/pages/construction/delivery-form.tsx` | | `construction` |
| `/construction/defects` | `src/pages/construction/defects.tsx` | | `construction` |
| `…/defects/new`, `/:defectId` | `src/pages/construction/defect-form.tsx` | | `construction` |
| `/construction/extras` (list, page, form) | `src/pages/construction/extras.tsx` | `src/mocks/extras.ts` (`useExtras`) | `extras` |
| `/construction/measurements` | `src/pages/construction/measurements.tsx` | | `construction` |
| `/construction/tasks` (list and form) | `src/pages/construction/tasks.tsx` | `src/mocks/tasks.ts` (`useTasks`) | `construction` |
| `/construction/orders` (list and form) | `src/pages/construction/orders.tsx` | `src/mocks/orders.ts` (`useOrders`) | `procurement` |
| `/construction/trips` (list and form) | `src/pages/construction/trips.tsx` | `src/mocks/trips.ts` (`useTrips`) | `procurement` |
| `/construction/engineers` | `src/pages/construction/engineers.tsx` | `src/mocks/engineers.ts` (`searchEngineers`) | `procurement` |

### Schedule

| Route | Page | Mock | Texts |
| --- | --- | --- | --- |
| `/schedule/planner` | `src/pages/schedule/planner.tsx` | `src/mocks/schedule.ts` (`useSchedule`) | `schedule` |
| `/schedule/planner/new`, `/:stepId` | `src/pages/schedule/step-form.tsx` | `src/mocks/schedule.ts` | `schedule` |
| `/schedule/calendar` (and closures) | `src/pages/schedule/calendar.tsx` | `src/mocks/calendar.ts` (`useCalendar`) | `schedule` |

### HRM and chat (`src/mocks/hrm.ts`: `useHrm`, plus the other mock named)

`employees`, `subcontractors` and `students` share their pages; `src/pages/hrm/kinds.ts` maps kind to address.

| Route | Page | Other mock | Texts |
| --- | --- | --- | --- |
| `/hrm/<kind>` | `src/pages/hrm/people.tsx` | | `hrm` |
| `/hrm/<kind>/:workerId` | `src/pages/hrm/person.tsx` | | `hrm` |
| `/hrm/<kind>/new`, `/:workerId/edit` | `src/pages/hrm/person-form.tsx` | | `hrm` |
| `/hrm/hours` | `src/pages/hrm/hours.tsx` | | `hours` |
| `/hrm/timesheets` | `src/pages/hrm/timesheets.tsx` | | `hrm` |
| `/hrm/leave` | `src/pages/hrm/leave.tsx` | `src/mocks/leave.ts` (`useLeave`) | `hrm` |
| `/hrm/payroll` | `src/pages/hrm/payroll.tsx` | `src/mocks/leave.ts` | `hrm` |
| `/hrm/forms` (list and form) | `src/pages/hrm/forms.tsx` | `src/mocks/forms.ts` (`useForms`) | `hrm` |
| `/hrm/announcements` | `src/pages/hrm/announcements.tsx` | | `hrm` |
| `/hrm/chat` | `src/pages/hrm/chat.tsx` | `src/mocks/chat.ts` (`useChat`) | `chat` |

### Assets and finance

| Route | Page | Mock | Texts |
| --- | --- | --- | --- |
| `/assets/fleet`, `/assets/tools` | `src/pages/assets/assets.tsx` | `src/mocks/assets.ts` (`useAssets`) | `assets` |
| their `/new`, `/:assetId` | `src/pages/assets/asset-form.tsx` | `src/mocks/assets.ts` | `assets` |
| `/finance/invoices` | `src/pages/finance/invoices.tsx` | `src/mocks/finance.ts` (`useFinance`) | `finance` |
| `/finance/invoices/new` | `src/pages/finance/invoice-form.tsx` | `src/mocks/finance.ts` | `finance` |
| `/finance/invoices/:invoiceId` | `src/pages/finance/invoice.tsx` | `src/mocks/finance.ts` | `finance` |
| `/finance/cashflow` | `src/pages/finance/cashflow.tsx` | `src/mocks/finance.ts` | `finance` |
| `/finance/balance-sheet` | `src/pages/finance/balance-sheet.tsx` | `src/mocks/finance.ts` | `finance` |

### Business, access and settings

Users and groups (`/identity/users`, `/identity/groups`) are the pages of `module-identity`, not files here.

| Route | Page | Data | Texts |
| --- | --- | --- | --- |
| `/identity/roles` | `src/pages/access/roles.tsx`, `src/pages/access/permission-tree.tsx` | `src/prototype/access.ts` | `access` |
| `/business/external` | `src/pages/business/external.tsx` | `src/prototype/access.ts` | `access` |
| `/business/audit` | `src/pages/business/audit.tsx` | `src/prototype/audit.ts` | `access` |
| `/business/gdpr` | `src/pages/business/gdpr.tsx` | `src/mocks/privacy.ts` | `access` |
| `/settings` (tabs) | `../dashboard/src/pages/settings/settings-layout.tsx` | | `settings` |
| `/settings/appearance` | `src/pages/settings/appearance.tsx` | | `settings` |
| `/settings/branding` | `src/pages/settings/branding.tsx` | | `look` |
| `/settings/notifications` | `src/pages/settings/notifications.tsx` | | `prefs` |

## The prototype's own shared parts

Check here before writing a new one. These serve this product only: cross-product code belongs in the framework.

### Components

| File | What it gives |
| --- | --- |
| `src/components/list-kit.tsx` | Lists: `ListToolbar`, `ChoiceBar`, `DataList`, `DataRow`, `EmptyState`, `RowAction` |
| `src/components/form-kit.tsx` | Forms: `FormPage`, `FormSection`, fields, chips, `BackLink`, `Crumbs`, `Fact` |
| `src/components/data-table.tsx` | `DataTable` |
| `src/components/pager.tsx`, `src/components/paged-list.tsx` | `Pager`, `PagedList` |
| `src/components/controls.tsx` | `NativeSelect`, `Textarea` |
| `src/components/prototype-kit.tsx` | `ConstructionKit`: texts and rows per page for the kits of `framework-ui-prototype` |
| `src/components/number-input.tsx` | `NumberInput` |
| `../dashboard/src/components/choice-list.tsx` | `ChoiceList` (radio rows) |
| `src/components/line-rows.tsx` | `LineRows` |
| `src/components/review-line.tsx` | `ReviewLine` of a bill of quantities |
| `src/components/confirm-dialog.tsx`, `../dashboard/src/components/ui/dialog.tsx` | `ConfirmDialog`, `Dialog`, `Sheet` |
| `src/components/charts.tsx` | `BarChart`, `StatTile`, `ShareBar`, `Panel` |
| `src/components/hours-grid.tsx` | `HoursGrid` |
| `src/components/period-bar.tsx` | `PeriodBar` |
| `../dashboard/src/components/sign.tsx` | `Sign` (ISO 7010 signs) |
| `src/components/status-badge.tsx` | `StatusBadge` |
| `src/components/order-status-badge.tsx`, `src/components/site-status-badge.tsx` | Badges of orders and sites |
| `src/components/next-step.tsx` | `NextStep` of a project |
| `src/components/expiry-editor.tsx`, `src/components/expiry-line.tsx` | Dates that run out |
| `src/components/files-panel.tsx` | `FilesPanel` |
| `src/components/tasks-panel.tsx` | `TasksPanel`, `TaskRow` |
| `src/components/chat-panel.tsx`, `src/components/chat-tabs.tsx` | `ChatPanel`, `ChatTabs` |
| `src/components/engineer-search.tsx` | `EngineerSearch` |
| `src/components/weather.ts` | `WEATHER` icons |
| `src/components/site-trail.tsx` | `useSiteTrail` |
| `src/components/page-frame.tsx` | `PageFrame`: read-only note and guard of a page |
| `src/components/gated.tsx`, `src/components/forbidden-view.tsx` | `Gate`, `GLink`, `ForbiddenView` |
| `../dashboard/src/components/install-app.tsx` | `InstallApp`, `ConnectionBar` |
| `../dashboard/src/components/theme/tenant-look.tsx` | `TenantLook` |
| `../dashboard/src/components/auth/auth-shell.tsx` | Frame of the sign-in pages |

### Shell and menu

| File | What it gives |
| --- | --- |
| `../dashboard/src/components/layout/app-shell.tsx` | `AppShell` |
| `../dashboard/src/components/layout/sidebar.tsx`, `../dashboard/src/components/layout/topbar.tsx` | Menu and top bar |
| `../dashboard/src/components/layout/bottom-nav.tsx`, `../dashboard/src/components/layout/mobile-nav.tsx` | Menu on a phone |
| `src/components/layout/quick-add.tsx` | `QuickAdd`, `useQuickActions` |
| `src/components/layout/nav-data.ts` | Menu entries, `navGate` |
| `../dashboard/src/components/list/entity-shell.tsx`, `../dashboard/src/components/list/field.tsx` | `EntityPageHeader`, `Field` |

### Hooks and helpers

| File | What it gives |
| --- | --- |
| `src/hooks/use-format.ts` | `useFormat`: money, numbers, dates |
| `src/hooks/use-can-open.ts` | `useCanOpen` |
| `src/lib/use-paged.ts`, `src/lib/page-size.ts` | `usePaged`, rows per page |
| `src/lib/permissions.ts` | The permission tree, `canOpen` |
| `src/lib/periods.ts`, `src/lib/expiry.ts` | Time spans, dates that run out |
| `src/lib/parse-price.ts` | `parsePrice` |
| `src/lib/geo.ts` | Distances, driving time |
| `src/lib/site-money.ts` | `siteMoney` |
| `src/lib/chat-access.ts` | `isIn`: who is in a conversation |
| `../dashboard/src/lib/tenant-theme.ts`, `../dashboard/src/lib/reading.ts` | Brand theme, text size and contrast |
| `../dashboard/src/lib/pwa.ts` | Install and offline (`../dashboard/pwa/`) |

## Mock data and fake backend

A module's mock stands with its screens above. A module file never imports another module's file.

| File | What it does |
| --- | --- |
| `src/mocks/index.ts` | Loads the modules, so each hears the bus |
| `src/mocks/contracts.ts` | Snapshot and event types the modules share |
| `src/mocks/bus.ts` | `publish`, `on` |
| `src/mocks/util.ts` | Dates, ids, `createStore` |
| `src/mocks/scenario.ts` | The demo story every mock builds from |
| `src/mocks/row-access.ts` | Which rows a person may see |
| `src/prototype/mock-api.ts` | The browser answers the API: `installMockApi` |
| `src/prototype/mock-http.ts`, `src/prototype/mock-identity.ts` | Answer shapes, Identity endpoints |
| `src/prototype/mock-data.ts` | The signed-in user and notifications |
| `src/prototype/access.ts` | Accounts, roles, groups, sign-in |
| `src/prototype/audit.ts`, `src/prototype/activity.ts` | The event log and what writes to it |
| `src/realtime/realtime-provider.tsx`, `src/sse/sse-provider.tsx` | Stand-ins with no server |

## Tests and docs

| File | What it walks |
| --- | --- |
| `tests/flows.spec.ts` | What the buttons do, flow by flow |
| `tests/screens.spec.ts` | Every screen: accessibility in en and sl, phone layout |
| `tests/languages.spec.ts` | The other four languages |
| `tests/owner.spec.ts` | A job from new customer to closed site |
| `tests/external.spec.ts` | Outside partners and row-level access |
| `tests/design-system.spec.ts` | Contrast, control size, paging |
| `tests/pwa.spec.ts` | Install and offline |

- Rules of the prototype, module links, how to run: [docs/prototypes.md](../../docs/prototypes.md).
- Design: [docs/design-system.md](../../docs/design-system.md).
- Checks to run after a change: the "Check" section of the `add-screen` skill.
