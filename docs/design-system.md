# The design system

How Construction looks and behaves, and which file decides it. It was built and proven in the dashboard prototype ([prototypes.md](prototypes.md)). The tenant app has it now; the admin app does not yet. Paths are relative to `clients/dashboard`; the prototype reads the same files.

## Who it is for

The same app is used by a worker who opens it twice a day on a phone, in gloves and in the sun, and by an architect or an office that works in it for hours. So:

- **Phone first.** Every page is written for a phone and widened for a tablet and a desk.
- **One thing per screen.** One main action in blue, everything else quiet: white surfaces, thin lines, no boxes in boxes, no decoration.
- **Understood before it is read.** A status has a shape, a colour and a word, and the shapes are ones a person on a site already knows.
- **Plain words.** A button says what happens ("Save the customer"). No abbreviations, no terms of the system.

## The signs

Safety signs (ISO 7010) are the same in every country, so the app uses them for its statuses (`src/components/sign.tsx`):

| Sign | Means | Examples |
| --- | --- | --- |
| Blue circle (`do`) | Do this, or it is under way | in progress, sent |
| Yellow triangle (`watch`) | Look at this | expires soon, a line to check |
| Green square (`safe`) | Done, in order | paid, closed, matched |
| Red octagon (`stop`) | A problem | overdue, a critical defect |
| Open ring (`none`) | Nothing has happened yet | to do, draft |

A sign always stands next to its word. A tenant cannot change the sign colours: red means stop in every firm.

## The tokens

`src/styles/theme.css` is the only file with colours and sizes. It has three layers, and a page uses only the second and the third:

1. **Tenant** (`--tenant-primary`, `--tenant-font`, `--tenant-radius` and the two colours worked out from the first): what a firm may change.
2. **Meaning** (`--background`, `--primary`, `--muted-foreground`, `--border`, `--sign-*`, …): the names the utilities read, such as `bg-primary`.
3. **Size:**

| Token | Comfortable | Compact | For |
| --- | --- | --- | --- |
| `--control-h` | 3 rem (48 px) | 2.5 rem (40 px) | every button, field and tab |
| `--list-row-py` | 0.875 rem | 0.5 rem | the padding of a list row |
| `--page-gap` | 1.75 rem | 1.25 rem | the space between the parts of a page |
| `--sign-size` | 1.125 rem | the same | a sign |
| `--type-title`, `-section`, `-row`, `-body`, `-small`, `-caption` | 1.75, 1.25, 1.0625, 1, 0.9375, 0.8125 rem | the same | the only text sizes |

Sizes are in rem, so the text size a person chooses scales the whole page.

`src/styles/components.css` gives the controls of all three owners (the prototype, the dashboard and the packages' pages) the same look. It is the bridge until the framework's components read these tokens themselves.

The typeface is Atkinson Hyperlegible Next, self-hosted. The Braille Institute drew it for people with low vision: 0 and O, 1, l and I are easy to tell apart, which also helps with quantities and invoice numbers.

## The parts

A page is put together from these and styles nothing itself:

| Need | Use |
| --- | --- |
| A list | `ListToolbar`, `DataList`, `DataRow`, `EmptyState` (`components/list-kit.tsx`) |
| A table | `components/data-table.tsx`: a table on a desk, rows on a phone |
| Pages of a list | `Pager` and `usePaged` (`components/pager.tsx`, `lib/page-size.ts`) |
| A form | `FormPage`, `FormSection` (`components/form-kit.tsx`): one column, the save button in reach of the thumb |
| A choice of a few | the choice bar of the list kit; the chosen one is dark, because blue means "do this" |
| A status | `Sign` with its word, or a status badge |
| A figure or a chart | `components/charts.tsx` |
| A question | `ConfirmDialog`; a dialog is never a form |

**Every list and table is paged**: 10 rows on a desk and 5 on a phone, "Back" and "Next", and the rows shown ("1–5 of 25"). Each person can change both numbers in Settings, Appearance. The packages' own pages (users, groups, sessions) still have their own page sizes, 20 to 50 rows, and their own pager.

## Moving around

On a phone and a tablet a bar at the bottom holds the three places a person needs most, Add and Menu: a worker sees Overview, Sites and Hours, an accountant the invoices and customers, by what they may open. **Add** opens the things a person makes most. On a desk the menu is at the side. A form hides the bar, so its save button takes that place.

A page reached through a site keeps the site in its address (`?site=`) and shows the way there as a trail, "Sites, the site, Site diary, New entry", in place of the one "back" link (`components/site-trail.tsx`, `Crumbs`). Back, cancel and save stay with that site.

## Accessibility

The target is WCAG 2.1 AA, and more where a site asks for it:

- Controls are at least 44 px on a phone. Moving is always possible without dragging: the planner's bars also follow the arrow keys.
- Settings, Appearance has **text size** (normal, large, largest), **contrast** (as the device, high, normal) and light or dark. High contrast is for reading in the sun and keeps 7:1 for text.
- Nothing is told by colour alone. Reduced motion is respected. A keyboard sees where it is.
- At 320 px wide, in German with the largest text, no page scrolls sideways.

An automatic check would find only a part of the problems. Before the design is approved, people who use a screen reader, and workers on a site, should try it.

## Languages

Slovenian, Serbian (Latin script), Croatian, English, Italian and German. The texts are in `src/locales/<language>/`, one file per namespace. Dates, numbers and plurals follow the language (`hooks/use-format.ts`, i18next plural keys).

- A new text is added in all six languages in the same change; `npm run check:i18n` fails on a missing one.
- Leave room: German and Italian are often a third longer than English. Let a label wrap; never cut it.
- `src/locales-shell/` holds the texts of the dashboard's own shell in the four languages the dashboard does not have yet.
- **The Croatian, Serbian, Italian and German texts have not been read by a native speaker yet.** The Serbian ones were derived from the Croatian. They need that review before customers see them.

## A tenant's own look

In Settings, Branding a firm sets its name and logo, one colour, a font (one of four, or its own file) and the corners (square, soft, round). `src/lib/tenant-theme.ts` works out the rest: the letters on the colour are black or white, whichever is stronger, and the colour is darkened or lightened wherever it is used as text, so no choice makes the app unreadable. A letter the firm's font lacks (č, ć, đ, ß) comes from the product's font.

## The installed app (PWA)

The app installs on the home screen (`public/manifest.webmanifest`, `public/icons/`, `lib/pwa.ts`) and opens without a signal. The service worker (`pwa/service-worker.js`, completed by the build) keeps the app itself and **never** anything under `/api`, `/bff` or `/storage`: that is a firm's data, and a kept copy would outlive the sign-out on a shared phone. Without a signal a notice says so. A new version waits until the person accepts it, so a half-written form is never lost.

It does not run in the dev server; use a build. **Saving without a signal is not part of the prototype.** It needs a queue in the browser and endpoints that accept the same request twice, and is a decision for the real app.

## The checks

These run in `clients/dashboard-prototype`; `clients/dashboard` has the colour and catalog checks and its own tests of the shell and the settings.

| File | Checks |
| --- | --- |
| `tests/screens.spec.ts` | every screen opens on a desk; the main ones on a phone, without sideways scroll |
| `npm run check:colors`, `check:i18n` | no colour outside `theme.css`; every text in every language |

The contrast of the tokens, the size of controls, paging, the other languages on screen, accessibility and the installed app are promises no test of the prototype checks; a screen's tests are written in the real app when it moves there ([prototypes.md](prototypes.md)).

## What the tenant app has, and what is still only in the prototype

Step 1.1.6 moved the look, the shell, the sign-in frame, the appearance and branding settings and the installed app into `clients/dashboard`, in English and Slovenian. The parts of `list-kit` and `form-kit`, the pages and their data stay in `clients/dashboard-prototype`: each feature step builds its own screen from them. Also still only in the prototype:

- **Add** (the top bar and the bottom bar show it once the app has something to add; `components/layout/quick-add.tsx` is empty until then);
- **rows per page**, because the real lists do not read a chosen size;
- **a firm's own font file**, because the tenant theme has no `fontUrl`;
- **notification preferences**, because the API has no endpoint for them;
- **Serbian, Croatian, Italian and German.**

Rules of `components.css` go away one by one as the framework's components read the tokens.

## What the framework needs

These are changes in `tl-framework`, not here:

- **Tokens in the components of `framework-ui`:** the control height, the row height and the text sizes, a touch size, a select and a text area.
- **The packages' pages** (`module-identity`, `module-parties`) in Serbian, Croatian, Italian and German. Until then those pages show English.
- **A page size the app can set** on the packages' lists, and the same pager.
- **The API's languages** (`LocalizationOptions:Languages`): its messages and e-mails in the same six.
- **A `fontUrl` in the tenant theme**, for a firm's own font file, and `displayName` in its brand assets.
- **A manifest per tenant**, if the icon and name on the home screen should be the firm's. Today they are the product's.
