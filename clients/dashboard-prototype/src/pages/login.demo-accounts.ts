// The demo accounts of the sign-in page ("Stopite v katero koli vlogo"): the people of the demo firm, read live from the
// tenant's list of people (src/prototype/access.ts), so a person the tenant administrator has just invited is on the
// list at once, signs in with their own permissions, and the menu shows what those permissions allow.
// The dashboard's own file lists the accounts the demo seed makes; this one takes its place in the prototype.
import { ADMIN_PERMISSIONS } from "@/lib/permissions";
import { DEMO_PASSWORD, accounts, effectivePermissions, type Account } from "@/prototype/access";
import { sl } from "@/prototype/mock-http";

export type DemoTier = "tenant-admin" | "manager" | "support" | "basic";

export type DemoAccount = {
  email: string;
  password: string;
  tenant: string;
  tenantLabel: string;
  firstName: string;
  lastName: string;
  /** What the person may do, as the chip in the row says. */
  tier: DemoTier;
  /** One line about the person's job, under the name. */
  persona: string;
};

export { DEMO_PASSWORD };

const TENANT = "kranjc";
const TENANT_LABEL = "Kranjc Gradnje";

function tierOf(a: Account): DemoTier {
  const granted = effectivePermissions(a.id);
  if (ADMIN_PERMISSIONS.some((p) => granted.includes(p))) return "tenant-admin";
  if (granted.some((p) => p.endsWith(".Manage"))) return "manager";
  return "basic";
}

const toDemo = (a: Account): DemoAccount => ({
  email: a.email,
  password: DEMO_PASSWORD,
  tenant: TENANT,
  tenantLabel: TENANT_LABEL,
  firstName: a.firstName,
  lastName: a.lastName,
  tier: tierOf(a),
  persona: a.job,
});

/** The people of the firm, as a live list: `accounts` is read each time the picker opens. */
export const DEMO_ACCOUNT_GROUPS: Array<{
  tenant: string;
  tenantLabel: string;
  blurb: string;
  accounts: DemoAccount[];
}> = [
  {
    tenant: TENANT,
    tenantLabel: TENANT_LABEL,
    blurb: "demo",
    get accounts() {
      return accounts().filter((a) => a.isActive).map(toDemo);
    },
  },
];

/** The chip of a row; read as text when the row draws, so it follows the language on screen. */
export const TIER_LABEL: Record<DemoTier, string> = {
  get "tenant-admin"() {
    return sl() ? "Skrbnik podjetja" : "Company administrator";
  },
  get manager() {
    return sl() ? "Vodja modula" : "Module manager";
  },
  get support() {
    return sl() ? "Podpora" : "Support";
  },
  get basic() {
    return sl() ? "Član" : "Member";
  },
};
