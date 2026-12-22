// What the modules share, and nothing else: the small snapshots a module keeps of another module's data, and the events
// that keep them current (the skill `module-link`, docs/prototypes.md "Module links"). A module file imports this file
// and `bus.ts`, never another module's file. In the backend these are the `.Contracts` projects and the Outbox events.

export type CustomerRef = { id: string; name: string; email: string; address: string };
export type SiteRef = { id: string; name: string; address: string };
export type WorkerKind = "employee" | "subcontractor" | "student";
export type WorkerRef = { id: string; name: string; kind: WorkerKind };
export type AssetRef = { id: string; name: string };
/** What an invoice needs of an accepted quote: the project and the amounts. Not its lines. */
export type QuoteRef = { projectId: string; projectName: string; version: number; net: number; vat: number; total: number };

export type AppEvent =
  | { type: "customer.changed"; customer: CustomerRef }
  | { type: "worker.changed"; worker: WorkerRef }
  | { type: "asset.changed"; asset: AssetRef }
  | { type: "site.changed"; site: SiteRef; customerId: string | null }
  | { type: "quote.accepted"; quote: QuoteRef; customer: CustomerRef | null }
  | { type: "site.started"; projectId: string }
  | { type: "invoice.created"; projectId: string; invoiceId: string }
  | { type: "diary.saved"; entryId: string; site: SiteRef; date: string; workers: WorkerRef[]; hoursEach: number }
  | { type: "diary.deleted"; entryId: string };

export type EventType = AppEvent["type"];
