---
name: add-screen
description: Add a screen (a list, a detail, a form page) of a module to the dashboard prototype, built so the same screen is copied unchanged into the real client app once approved. Use when adding or changing any page of clients/dashboard-prototype. For the module's data and its links to other modules, read module-link.
argument-hint: "[module] [feature] [list|detail|form]"
metadata:
  owner: project
---

# Add a screen

**Read `clients/dashboard-prototype/INDEX.md` first** and open only the files it points to. Shared functionality must
be part of the framework (`tl-framework`), not of this repository.

A screen of the prototype is the screen of the real app, drawn first on mock data. When Trislab approves it (step
1.1.6), its page, its parts and its texts move into `clients/dashboard` as they are; only the mock module behind it
is replaced by the module's API. So write it as you would write the real one. Read `docs/prototypes.md` once, and
`module-link` when the screen shows data of another module.

## The route and the menu

1. A route is `/<module>/<feature>`, then `/:id` for one item, `/new` for a form: `/crm/customers`,
   `/crm/customers/:id`, `/crm/customers/new`. A module is one backend unit (`crm`, `quotes`, `construction`,
   `schedule`, `hrm`, `assets`, `finance`); never a route that skips the module.
2. Add the feature to its module in `src/components/layout/nav-data.ts`. A feature that is only planned has
   `planned: true` and a `hintKey` (`planned.<id>` in `common.json`, all languages): its route opens the "not built
   yet" page. When you build it, remove `planned`.
3. Add the lazy route in `src/routes.tsx`, guarded with `navGate("/<module>/<feature>")`, and its namespace in the
   `lazyNamed` call.

## The page

- **Lists** are made of `src/components/list-kit.tsx` (`ListToolbar`, `DataList`, `DataRow`, `EmptyState`,
  `RowAction`). A list never styles its own rows: density in Settings, Appearance changes them all.
- **A form is a page, not a dialog.** It is a route (`/new`, `/:id/edit`) built with `FormPage` and `FormSection` from
  `src/components/form-kit.tsx`: one column, the actions in a bar fixed to the bottom on a phone, Back to the list, a
  toast on save and a return to where the person came from. A dialog is only for a quick confirmation (delete,
  discard), through `confirm-dialog.tsx`.
- **Mobile first.** Write the phone layout first and widen with `sm:` and `lg:`. Targets are at least
  `min-h-[var(--control-h)]` (48 px, 40 px when compact); no horizontal scroll at 320 px with the largest text; inputs use `text-base`
  (16 px) so a phone doesn't zoom; wide tables become rows on a phone.
- **One look** (`docs/design-system.md`): one main action per page, a status as a `Sign` with its word, sizes from the
  tokens, and every list and table paged (`usePaged`, `Pager`).
- **Data comes from the module's own mock file** (`src/mocks/<module>.ts`) through its hooks and actions, never from
  another module's file. What a screen shows of another module is a snapshot stored in its own module (see
  `module-link`).
- Pages are named exports, one per file in `src/pages/<module>/<feature>.tsx`. Per-call data goes through the action's
  argument. No raw colour: use the theme's variables (`scripts/test-clients.sh` fails on a raw colour).
- Every text is in `src/locales/<language>/<namespace>.json` for all six languages (en-US, sl-SI, hr-HR, sr-Latn-RS,
  it-IT, de-DE), with the namespace registered in `src/i18n.ts` and named on its route. Slovenian plural keys use
  `_one`, `_two`, `_few`, `_other`; Croatian and Serbian `_one`, `_few`, `_other`. A label says what the person does
  ("Save the customer"), and an empty state says what to do next.

## Check

1. `npx tsc -b`, `npm run lint`, `npm run check:i18n`, and `framework-ui-check-colors src` in
   `clients/dashboard-prototype`.
2. Add the screen to `tests/screens.spec.ts` (`SCREENS`, `RECORD_PAGES` or `OTHER_PAGES`), which checks that it
   opens. Run only what you changed, once.
3. Update the module table in `docs/prototypes.md`.
4. Add the new files to `INDEX.md`, then run `node scripts/check-prototype-index.mjs` from the repository root.

## Move a screen into the real dashboard

Write its flow test and its accessibility test in `clients/dashboard/tests`, take its lines out of "Flows to test when
the screen is built" in `docs/prototypes.md`, and delete the prototype's copy of the screen: the prototype then reads
it from the app.
