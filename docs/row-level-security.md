# Row-level security across all modules

Status: research and a decision proposal, shown working in the UI prototype (`clients/dashboard-prototype`, `src/mocks/row-access.ts`). Nothing of it is built in the backend yet, and the building block belongs to `tl-framework` (see section 8).

## 1. The need

The owner of a tenant invites outside parties: **investors**, **architects** and **supervisors**. Each gets a role, and each sees only the rows that belong to the sites the owner gave them. An investor with one site must not see another investor's site, its diary, its invoices, its chat or its defects, in any module, and not through a count, a total, a search or an export.

Two questions are kept apart:

| Question | Answered by | Example |
| --- | --- | --- |
| *What* may the person do? | the **permission** of the role | `Permissions.Construction.Defects.Write`: may register a defect |
| *On which rows?* | the **row scope**: grants of the person | the sites `mlinska-fasada` and `horvat-podstresje` |

A permission without a row scope is how a firm's own staff work (all rows of the tenant). Tenant isolation (`BaseDbContext`) is the outer ring; the row scope is an inner ring inside one tenant.

## 2. Options considered

| Option | What it is | For | Against |
| --- | --- | --- | --- |
| A. `Where` in every handler | Each query adds `.Where(x => scope.Sites.Contains(x.SiteId))` | Nothing to build | One forgotten handler is a leak; it cannot be reviewed as a whole. Rejected. |
| B. EF Core named global query filter | A marker interface on the entity; `BaseDbContext` adds one filter for all marked entities, as it does for the tenant | One place; covers every query of every module, including `Include`, counts and sums; testable by an architecture test; the framework already has `AppendGlobalQueryFilter` and named filters | Only EF queries; raw SQL, `ExecuteSql`, `IgnoreQueryFilters` and other tools bypass it; no protection for writes of foreign keys |
| C. PostgreSQL row-level security | `CREATE POLICY` per table, reading `current_setting('app.…')` that the connection sets | Enforced by the database, whatever the code does; also covers raw SQL, reports and a future second service | Needs the session values on every connection (pooling, background jobs); migrations and tests are harder; the policy is a second copy of the rule |
| D. **B as the rule, C as a second lock** | The EF filter is the rule everyone meets; PostgreSQL policies repeat it on the tables that hold the most sensitive rows | Defence in depth: a forgotten `IgnoreQueryFilters` still cannot read another site | Two things to keep equal (one test does that) |

**Recommendation: D, built in two steps.** Step 1 is option B for every module (it is what gives the global effect and is enough for the first release). Step 2 adds option C on the tables that hold money and personal data (invoices, delivery notes, measured quantities, the diary) once step 1 is in use.

## 3. The model

```text
Role            row_scope: all | assigned          (what the role reaches)
SiteGrant       tenant_id, user_id, site_id, granted_by, granted_at, expires_at?
Person          kind: staff | investor | architect | supervisor,  party_id (the customer or engineer record)
```

- A person's **row scope** is computed once per request: `Unrestricted` when any of their roles has `row_scope = all`; otherwise the set of their `SiteGrant`s (and, for an investor, their own customer id). A person with no role and no grant reaches nothing: **default deny**.
- The scope is cached per user (`caching.md`) and dropped by the event `site-grant.changed` (`eventing.md`), so a revoked grant works at once.
- Grants are given by an owner through one page (the prototype's *Outside partners*, `/business/external`). Giving a grant is audited.
- Every row that belongs to a site carries the **`SiteId` itself**, copied down from its parent (a diary entry, a defect, a measure, an invoice line each hold `SiteId`). The filter then never needs a join, and a cross-module row (a chat, a file) is scoped by the id it already holds. A row that belongs to no site is **staff-only** until a policy says otherwise.

## 4. Step 1: one EF Core filter for all modules

Marker interfaces in the framework's persistence package, next to `IHasTenant`:

```csharp
public interface IScopedToSite { Guid SiteId { get; } }          // most rows
public interface IScopedToCustomer { Guid CustomerId { get; } }  // a customer's own record, contracts
public interface IStaffOnly { }                                  // a row an outside party never sees
```

`BaseDbContext.OnModelCreating` already applies the tenant filter to every entity (`ApplyTenantIsolationByDefault`). The same place adds a **named** row-access filter, so it is never lost by a subclass that calls `base.OnModelCreating` last (the rule of `database.md`):

```csharp
modelBuilder.AppendGlobalQueryFilter<IScopedToSite>("RowAccess",
    e => RowScope.Unrestricted || RowScope.SiteIds.Contains(e.SiteId));
```

- `RowScope` is a property of the DbContext, filled from `IRowScopeAccessor` (the request's scope), exactly as the tenant is. EF parameterises it per context instance; `Contains` on the list becomes `= ANY(@p)`.
- An entity that is neither marked nor declared `IGlobalEntity` or `IStaffOnly` makes `Architecture.Tests` fail: every entity is classified on purpose. That is the test that makes the default safe when a module adds an entity.
- `IStaffOnly` entities get the filter `e => RowScope.Unrestricted`.
- The filters are **named**, so a handler that needs another tenant's or another site's rows (a job, a migration) calls `IgnoreQueryFilters(["RowAccess"])`, never plain `IgnoreQueryFilters()`; the `database.md` rule "re-filter explicitly" applies, and a Roslyn analyzer or a test greps for the plain call.
- Aggregates need nothing: a total, a count or a chart is computed under the filter, so an investor's overview adds up only their sites. (In the prototype every overview is read through the same filtered store.)

**Writes.** A read filter does not stop an insert or an update that names a foreign `SiteId`. A `SaveChanges` interceptor (next to `AuditableEntitySaveChangesInterceptor`) checks that the `SiteId` of every added or modified `IScopedToSite` entity is in the scope, and throws a 403 otherwise. The prototype does the same in the write functions (`canWriteSite`).

**Where modules meet.** A module reads another only through its `.Contracts`; a contract query therefore runs under the same request scope, so the filter applies across modules without the modules knowing it. Three places need care:

| Place | Rule |
| --- | --- |
| Integration events, outbox and inbox handlers, jobs | Run in a **system scope** (`Unrestricted`), never in a person's; an event carries the ids, not a person's view |
| Cache | The cache key holds the scope (a hash of the site ids) wherever a value is built from scoped rows; a value shared between people must be built unscoped and filtered after |
| Realtime and search | A SignalR group is per site, joined only for a granted site; a search index document carries `SiteId` and the query adds it as a filter |
| Files and chat | A file or a conversation holds the `SiteId` it is about (`level = site`, `scope`); the rest is staff-only |
| Exports and PDFs | Built by a handler under the person's scope, never by a job in a system scope |

## 5. Step 2: PostgreSQL row-level security as the second lock

Only for the tables with money or personal data. The application connects as a role that does not own the tables, and the policies are forced on:

```sql
ALTER TABLE invoicing.invoice ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoicing.invoice FORCE ROW LEVEL SECURITY;
CREATE POLICY row_access ON invoicing.invoice
  USING (tenant_id = current_setting('app.tenant_id')::uuid
         AND (current_setting('app.unrestricted') = 'on'
              OR site_id = ANY (string_to_array(current_setting('app.site_ids'), ',')::uuid[])))
  WITH CHECK (tenant_id = current_setting('app.tenant_id')::uuid
         AND (current_setting('app.unrestricted') = 'on'
              OR site_id = ANY (string_to_array(current_setting('app.site_ids'), ',')::uuid[])));
```

- A `DbConnectionInterceptor` runs `SELECT set_config('app.tenant_id', @t, false), set_config('app.unrestricted', …), set_config('app.site_ids', …)` when a pooled connection is taken, and resets them when it is returned. With `set_config(…, true)` inside a transaction it is safe for transaction-mode poolers; session-mode is needed otherwise.
- The migrator uses an owner role and bypasses the policies. A job sets the system scope on purpose.
- A default of the setting must **fail closed**: if `app.site_ids` is missing the policy returns no rows (`current_setting('app.site_ids', true)` is `NULL`, and `NULL` never matches).
- A test creates two scopes against a real PostgreSQL (Testcontainers) and checks that the SQL, run with the application's role, returns the same rows as the EF filter. That one test keeps the two copies equal.
- Cost: the policy adds a predicate to every query of the table; an index on `(tenant_id, site_id)` keeps it cheap. Measure before enabling it on a hot table.

## 6. What was built in the prototype

The prototype has no backend, so it shows the **behaviour** of step 1 in the browser, with the same shape, so the move is a copy of the idea and not a rewrite.

| Idea | Prototype |
| --- | --- |
| Row scope of the request | `src/mocks/row-access.ts`: `RowScope`, resolved from the signed-in person by `prototype/access.ts` (`scopeOf`) |
| The one filter, declared next to the data | `createStore(initial, policy)` in `src/mocks/util.ts`: the page hook `use()` returns only the person's rows; `get()` (the module's own code) stays whole. Each module gives its policy in one line (`bySite`, `byCustomer`, `staffOnly`, `recordBySite`) |
| Default deny | A row with no site is hidden from a restricted person; a table without a policy for outsiders is `staffOnly` |
| Role says which rows | `Role.rowScope`: `all` for the firm's roles, `assigned` for investor, architect and supervisor; the role form has the choice |
| Grants | `Account.siteIds`, edited on *Outside partners* (`pages/business/external.tsx`) |
| Write check | `canWriteSite` in `saveDefect`, `setDefectStatus`, `saveDiaryEntry`, `saveTask` |
| Modules covered | Construction (sites, diary, delivery notes, defects, income, measures, intros), Schedule, Orders, Trips, Tasks, Files, Chat, Finance (invoices, expenses; balance sheet staff-only), CRM (a customer sees their own record; enquiries staff-only), contracts, Quotes (projects) |
| Test | `tests/external.spec.ts` |

Three roles, each with a row scope of `assigned`:

| Role | Does | Money |
| --- | --- | --- |
| Investor | Reads the site, diary, schedule, measured quantities, quote, invoices and own contract; **registers defects** | Sees amounts of own quote, invoices, contract and measures |
| Architect | Reads the site (plans), diary, measured quantities, schedule, tasks and engineers' register; **registers defects** | None |
| Supervisor | Reads the site, delivery notes, orders and measures; **writes the site diary and tasks**; **registers defects** | Amounts of measured quantities only |

Demo people (all with the public demo password): investors Marija Rejec (Mlinska 12), Anja Horvat, Peter Novak, Roman Krušnik; architects Zala Kocjan (Mlinska 12 and the attic), Gregor Horvat (the extension and the bakery); supervisors Katja Zorn (Mlinska 12 and the bakery), Primož Rupnik (the extension and the attic). Each sees only their sites.

What the prototype leaves out on purpose: the pickers of the firm's own people (`listWorkerRefs`) are not row-filtered, because an outside party does not open them (the defect form hides *Who fixes it*); files at the level of a diary entry are staff-only until a diary entry's site is carried on the file; and the browser enforces nothing: the real endpoints and the database do (`security.md`).

## 7. Risks and how they are closed

| Risk | Closure |
| --- | --- |
| A new entity without a classification leaks | Architecture test: every entity is `IHasTenant`+scoped, `IStaffOnly` or `IGlobalEntity` |
| `IgnoreQueryFilters()` removes the row filter too | Only the named form is allowed; a test greps for the plain call |
| Raw SQL and `ExecuteSql` | Forbidden outside the migrator and the repository classes; PostgreSQL policies (step 2) cover what remains |
| Revoked grant still works from a cache | `site-grant.changed` event drops the scope cache; the scope has a short lifetime |
| An outside party's token reused in another tenant | The tenant filter is the outer ring and stays default-on |
| A job or an event handler running as a person | Jobs and handlers set the system scope explicitly; a person's scope is never captured in a closure |
| Search, charts, exports built from unscoped data | Each is built from a scoped query, or filtered by `SiteId` after |

## 8. Where each part goes

- **`tl-framework`** (a reusable building block): `IScopedToSite`, `IScopedToCustomer`, `IStaffOnly`, `IRowScopeAccessor`, the named `RowAccess` filter in `BaseDbContext`, the save interceptor, the PostgreSQL connection interceptor and the architecture test base class. It reaches this repository as a version bump. Several products need it (ADR-012: the second product is a candidate), so it is a building block and not product code.
- **Identity module** (framework): `Role.RowScope`, the `SiteGrant` entity with its endpoints and the `site-grant.changed` event, so every product gets the same grants.
- **This repository**: which entities are scoped by site, by customer or staff-only (`Construction`, `Quotes`, `Invoicing`, … each module marks its own), the three roles, the *Outside partners* page, and the tests per role. The `Customers and investors` row of the planned roles in `docs/product/README.md` changes in the pull request that builds it: the investor today has no account, only a signed link to the quote; an invited investor with an account is a new role.

## 9. Decisions to take

1. Is an investor a user of the tenant (a row in Identity with a grant) or an external identity with its own sign-in (Entra ID guest)? The prototype assumes a user of the tenant with a role.
2. A grant per site only, or also per phase or per file folder? The prototype and the proposal stop at the site; a finer grant is the same filter with another key.
3. Do grants expire? The model has `expires_at`; the page does not set it yet.
4. Step 2 on which tables, and when.
