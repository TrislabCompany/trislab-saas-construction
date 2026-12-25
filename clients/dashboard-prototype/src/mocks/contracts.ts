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
  | { type: "diary.deleted"; entryId: string }
  /** An invoice was paid (`paidOn`) or its payment was taken back (`paidOn` null): money in, for the site of the project. */
  | { type: "invoice.paid"; invoiceId: string; projectId: string; number: string; net: number; paidOn: string | null }
  /** A delivery note was paid (`paidOn`) or its payment was taken back: money out, for the site. */
  | { type: "delivery.paid"; deliveryId: string; site: SiteRef; supplier: string; number: string; net: number; paidOn: string | null }
  /** An enquiry became a job: Quotes starts a project for the customer, named after the enquiry. */
  | { type: "enquiry.won"; enquiryId: string; title: string; customer: CustomerRef }
  /** Measured work was certified for an interim invoice: Finance prepares it from the net amount. */
  | { type: "measurements.certified"; projectId: string; net: number }
  /** The schedule moved a site: the plan's first and last day. Construction follows with the site's dates. */
  | { type: "schedule.changed"; siteId: string; startOn: string; endOn: string }
  | ExtraEvent;

/** The investor approved an extra work that moves the end of the work: the site's end moves with it. */
export type ExtraEvent =
  | { type: "extra.approved"; siteId: string; extraDays: number }
  /** A finished, approved extra work is to be billed; Finance drafts the invoice and answers with its id. */
  | { type: "extra.billed"; extraId: string; projectId: string; projectName: string; customer: CustomerRef | null; title: string; net: number }
  | { type: "extra.invoiced"; extraId: string; invoiceId: string };

export type EventType = AppEvent["type"];
