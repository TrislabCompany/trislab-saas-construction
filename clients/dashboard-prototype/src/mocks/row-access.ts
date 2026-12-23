// Row-level security for the prototype: ONE place decides which rows of any module a person may see. A permission says
// what a person may do (open the defects page, write a defect); the row scope says to WHICH rows: an investor, an
// architect or a supervisor holds a list of sites ("grants") and sees only the rows that belong to them. The firm's own
// staff are unrestricted.
//
// The rules (the same as the PostgreSQL policies and EF Core filters of the product, docs/row-level-security.md):
//   1. Default deny: a restricted person sees a row only when a policy says so; a row with no site is not theirs.
//   2. The policy is declared once, next to the data, as a function `(state, scope) => state` given to `createStore`.
//      A page never filters for security: it reads the store and the store already holds only the person's rows.
//   3. A write to a row the person cannot see is refused (`canWriteSite`), not only hidden in the page.
//
// This file knows no module and no account: `prototype/access.ts` tells it who is signed in (`setRowScopeResolver`).

export type RowScope = {
  /** The firm's own staff: no row is held back. */
  unrestricted: boolean;
  /** The sites the person was given access to. */
  siteIds: readonly string[];
  /** The customers (investors) whose own records the person may see. */
  customerIds: readonly string[];
};

const EVERYTHING: RowScope = { unrestricted: true, siteIds: [], customerIds: [] };
let resolver: () => RowScope = () => EVERYTHING;

/** The sign-in tells the layer who is asking. Called once by `prototype/access.ts`. */
export const setRowScopeResolver = (next: () => RowScope) => {
  resolver = next;
};
export const rowScope = (): RowScope => resolver();

/** A short text that changes when the scope does, so a store knows to filter again. */
export const scopeKey = (scope: RowScope): string => (scope.unrestricted ? "*" : `${scope.siteIds.join(",")}|${scope.customerIds.join(",")}`);

export const canSeeSite = (siteId: string | null | undefined): boolean => {
  const scope = resolver();
  return scope.unrestricted || (siteId != null && scope.siteIds.includes(siteId));
};
export const canSeeCustomer = (customerId: string | null | undefined): boolean => {
  const scope = resolver();
  return scope.unrestricted || (customerId != null && scope.customerIds.includes(customerId));
};

/** True when a write to a row of this site is allowed: only a site the person was given. */
export const canWriteSite = canSeeSite;

/** The rows of a site a person was given. A row with no site is held back (default deny). */
export const bySite = <T>(rows: readonly T[], siteOf: (row: T) => string | null | undefined): T[] => (resolver().unrestricted ? [...rows] : rows.filter((r) => canSeeSite(siteOf(r))));
/** The rows that belong to a customer the person is (an investor sees only their own customer record). */
export const byCustomer = <T>(rows: readonly T[], customerOf: (row: T) => string | null | undefined): T[] => (resolver().unrestricted ? [...rows] : rows.filter((r) => canSeeCustomer(customerOf(r))));
/** A table nobody outside the firm's staff may read at all. */
export const staffOnly = <T>(rows: readonly T[]): T[] => (resolver().unrestricted ? [...rows] : []);
/** The entries of a record keyed by site id. */
export const recordBySite = <T>(record: Readonly<Record<string, T>>): Record<string, T> =>
  resolver().unrestricted ? { ...record } : Object.fromEntries(Object.entries(record).filter(([siteId]) => canSeeSite(siteId)));
