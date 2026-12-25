---
name: module-link
description: Connect one module to another without sharing its data - keep the other module's id and only the few fields this module needs, and keep them current from events. Use when a screen, an entity or a mock shows data that belongs to another module (a quote's customer, a site's workers, an invoice's quote).
argument-hint: "[consumer module] [provider module]"
metadata:
  owner: project
---

# Link two modules

**Read `clients/dashboard-prototype/INDEX.md` first** and open only the files it points to.

Every module can become its own service one day. So a module owns its data, offers a small public surface (its
`.Contracts`), and never reaches into another module's tables or files. When module B needs something of module A, B
**keeps what it needs**, not all of A's data. Read `.claude/rules/architecture.md` and `eventing.md` (the Outbox) first.

## The rule

1. **Store the id and a snapshot.** B stores A's id (a plain value, no foreign key) and the fields B needs to work and to
   show: a quote keeps the customer's `id`, `name`, `email` and `address`; a diary entry keeps each worker's `id`,
   `name` and `kind`. Nothing else: no history, no prices, no other relations.
2. **A publishes, B follows.** A raises an event when something B's snapshot depends on changes
   (`customer.changed`, `worker.changed`, `site.changed`, `quote.accepted`). B's handler updates its snapshots by id.
   Handlers are idempotent: the same event twice leaves the same result. An event carries ids and the changed
   fields, not whole entities.
3. **B asks nothing at read time.** A screen of B reads B's own data. If a screen needs the full record of A, it links
   to A's screen (`/crm/customers/:id`): the app composes the modules, the modules don't import each other.
4. **A page picks from A's public list.** A picker (choose a customer, choose workers) calls A's contract query
   (`listCustomers`, `listWorkers`) and stores the snapshot it gets. It is the only place B reads A.
5. **A never knows B.** A's events name no consumer. A new consumer is a new handler in B.

## In the prototype

- `src/mocks/contracts.ts` is the only file two module files share: the snapshot types (`CustomerRef`, `SiteRef`,
  `WorkerRef`, `AssetRef`, `QuoteRef`) and the event types. A module file imports from `contracts.ts` and `bus.ts`, never from
  another module's file. The pages (the composition) may import from several.
- `src/mocks/bus.ts`: `publish(event)` and `on(type, handler)`, synchronous, in memory. It stands for the Outbox.
- Each module file seeds its own data, exposes `use<Module>()` and its actions, and registers its handlers at load.
- The seeds must agree (the same customer id in CRM and in the quote's snapshot), so the links work on first load.

## Check

1. Change the provider's data in the UI and see the consumer's snapshot follow (a flow test does it: rename a customer,
   open its quote).
2. Delete or archive in A: B keeps its snapshot and shows it as it was; it does not break.
3. The table of links in `docs/prototypes.md` ("Module links") names provider, consumer, snapshot fields and event; add
   your link to it.
