// The tenant's people and what they may do, kept in the browser so a presentation can show it end to end: a tenant
// administrator invites a person, gives them a role or a group, and that person signs in with exactly those permissions.
// Users, roles and groups are the shapes of the Identity module (module-identity's pages read them through mock-api.ts).
// Example data: invented names, the one demo password is public by design.
import {
  ADMIN_PERMISSIONS,
  ALL_PERMISSIONS,
  BASIC_PERMISSIONS,
  MODULE_PERMISSIONS,
  manageOf,
  viewOf,
} from "@/lib/permissions";
import { WORKER_KEY } from "@/mocks/util";

/** The password of every demo account (the sign-in page lists the accounts, so nobody types it). */
export const DEMO_PASSWORD = "Gradnja2026!";

export type Account = {
  id: string;
  userName: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  isActive: boolean;
  emailConfirmed: boolean;
  /** The worker of the HRM module this person is, so "my hours" are theirs; null for someone who is not on site. */
  workerId: string | null;
  /** The roles given to the person directly; the groups they are in give more. */
  roleIds: string[];
  imageUrl: string | null;
  locale: string | null;
  twoFactorEnabled: boolean;
  /** One line about the person's job, for the demo account picker. */
  job: string;
};

export type Role = { id: string; name: string; description: string; permissions: string[]; isSystem: boolean };

export type Group = {
  id: string;
  name: string;
  description: string;
  isDefault: boolean;
  isSystemGroup: boolean;
  roleIds: string[];
  memberIds: string[];
  createdAt: string;
};

type State = { accounts: Account[]; roles: Role[]; groups: Group[]; currentId: string };

const KEY = "tl.prototype.access.v1";
const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

const account = (id: string, firstName: string, lastName: string, workerId: string | null, phone: string, job: string, roleIds: string[] = []): Account => {
  const userName = firstName.toLowerCase();
  return {
    id,
    userName,
    email: `${userName}@example.com`,
    firstName,
    lastName,
    phoneNumber: phone,
    isActive: true,
    emailConfirmed: true,
    workerId,
    roleIds,
    imageUrl: null,
    locale: null,
    twoFactorEnabled: false,
    job,
  };
};

const R_OWNER = "r-lastnik";
const R_LEAD = "r-vodja";
const R_OFFICE = "r-pisarna";
const R_WORKER = "r-delavec";

const seedRoles = (): Role[] => [
  {
    id: R_OWNER,
    name: "Lastnik",
    description: "Vse: vsi moduli, njihove nastavitve ter uporabniki, skupine in pravice podjetja.",
    permissions: [...MODULE_PERMISSIONS, ...ADMIN_PERMISSIONS],
    isSystem: true,
  },
  {
    id: R_LEAD,
    name: "Vodja gradbišč",
    description: "Gradbišča, terminski plan, sredstva in kadri; stranke in ponudbe le za branje.",
    permissions: [
      ...(["construction", "schedule"] as const).flatMap((m) => [viewOf(m), manageOf(m)]),
      ...(["assets", "hrm", "crm", "quotes"] as const).map(viewOf),
    ],
    isSystem: false,
  },
  {
    id: R_OFFICE,
    name: "Pisarna in računovodstvo",
    description: "Stranke, ponudbe in finance (z nastavitvami); kadri in gradbišča le za branje.",
    permissions: [
      ...(["crm", "finance"] as const).flatMap((m) => [viewOf(m), manageOf(m)]),
      ...(["quotes", "hrm", "construction"] as const).map(viewOf),
    ],
    isSystem: false,
  },
  {
    id: R_WORKER,
    name: "Delavec",
    description: "Gradbišče, terminski plan, sredstva in kadri (svoje ure, dopust in naloge); brez financ in strank.",
    permissions: (["construction", "schedule", "hrm", "assets"] as const).map(viewOf),
    isSystem: false,
  },
];

const seedAccounts = (): Account[] => [
  account("u-luka", "Luka", "Kranjc", "w-luka", "+386 41 000 201", "Direktor in vodja gradbišč", [R_OWNER]),
  account("u-maja", "Maja", "Rupnik", "w-maja", "+386 41 000 202", "Vodja gradbišča"),
  account("u-dejan", "Dejan", "Jovanović", "w-dejan", "+386 41 000 203", "Zidar"),
  account("u-bojan", "Bojan", "Hribar", "w-bojan", "+386 41 000 204", "Pomočnik"),
  account("u-nika", "Nika", "Šinkovec", "w-nika", "+386 41 000 205", "Študentka"),
  account("u-tim", "Tim", "Ažman", "w-tim", "+386 41 000 206", "Študent"),
  account("u-tina", "Tina", "Zupančič", null, "+386 41 000 207", "Računovodkinja"),
];

const seedGroups = (): Group[] => [
  { id: "g-vsi", name: "Vsi člani", description: "Vsak nov član pride sem; sama po sebi ne daje pravic do modulov.", isDefault: true, isSystemGroup: true, roleIds: [], memberIds: seedAccounts().map((a) => a.id), createdAt: ago(300) },
  { id: "g-uprava", name: "Uprava", description: "Lastnik in direktor podjetja.", isDefault: false, isSystemGroup: false, roleIds: [R_OWNER], memberIds: ["u-luka"], createdAt: ago(300) },
  { id: "g-vodje", name: "Vodje gradbišč", description: "Vodijo gradbišča in ekipe.", isDefault: false, isSystemGroup: false, roleIds: [R_LEAD], memberIds: ["u-maja"], createdAt: ago(280) },
  { id: "g-pisarna", name: "Pisarna", description: "Stranke, ponudbe in računovodstvo.", isDefault: false, isSystemGroup: false, roleIds: [R_OFFICE], memberIds: ["u-tina"], createdAt: ago(280) },
  { id: "g-teren", name: "Ekipa na terenu", description: "Zidarji, pomočniki in študenti na gradbiščih.", isDefault: false, isSystemGroup: false, roleIds: [R_WORKER], memberIds: ["u-dejan", "u-bojan", "u-nika", "u-tim"], createdAt: ago(260) },
];

function load(): State {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as State | null;
    if (stored && Array.isArray(stored.accounts) && Array.isArray(stored.roles) && Array.isArray(stored.groups) && stored.accounts.some((a) => a.id === stored.currentId)) return stored;
  } catch {
    // A blocked or damaged storage: the example people start again.
  }
  return { accounts: seedAccounts(), roles: seedRoles(), groups: seedGroups(), currentId: "u-luka" };
}

let state = load();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    localStorage.setItem(WORKER_KEY, currentAccount().workerId ?? "w-luka");
  } catch {
    // The choices then last until the page is closed.
  }
}

function change(next: Partial<State>) {
  state = { ...state, ...next };
  persist();
}

export const accounts = () => state.accounts;
export const roles = () => state.roles;
export const groups = () => state.groups;
export const accountById = (id: string) => state.accounts.find((a) => a.id === id);
export const roleById = (id: string) => state.roles.find((r) => r.id === id);
export const groupById = (id: string) => state.groups.find((g) => g.id === id);
export const currentAccount = () => accountById(state.currentId) ?? state.accounts[0]!;
export const fullName = (a: Pick<Account, "firstName" | "lastName">) => `${a.firstName} ${a.lastName}`.trim();

/** Every role a person has: the ones given to them and the ones of the groups they are in. */
const rolesIn = (st: State, id: string): Role[] => {
  const a = st.accounts.find((x) => x.id === id);
  if (!a) return [];
  const ids = new Set(a.roleIds);
  for (const g of st.groups) if (g.memberIds.includes(id)) for (const r of g.roleIds) ids.add(r);
  return st.roles.filter((r) => ids.has(r.id));
};
const permissionsIn = (st: State, id: string): string[] => {
  const all = new Set<string>(BASIC_PERMISSIONS);
  for (const r of rolesIn(st, id)) for (const p of r.permissions) all.add(p);
  return [...all];
};

export const effectiveRoles = (id: string): Role[] => rolesIn(state, id);

/** What a person may do: what every member may, and what each of their roles gives. */
export const effectivePermissions = (id: string): string[] => permissionsIn(state, id);

/** True when an edit would leave the signed-in person unable to open the access pages again (they would be locked out). */
export function wouldLockOut(edit: (s: State) => State): boolean {
  const next = edit(state);
  return !permissionsIn(next, next.currentId).includes("Permissions.Users.Update");
}

export type { State as AccessState };

export type Credentials = { ok: true; account: Account } | { ok: false; reason: "unknown" | "inactive" };

export function checkCredentials(email: string, password: string): Credentials {
  const found = state.accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
  if (!found || password !== DEMO_PASSWORD) return { ok: false, reason: "unknown" };
  return found.isActive ? { ok: true, account: found } : { ok: false, reason: "inactive" };
}

/** Signs a person in. Someone else than before needs a fresh start: "mine" in the pages is read once (mocks/hrm.ts). */
export function signInAs(id: string): { personChanged: boolean } {
  const before = state.currentId;
  change({ currentId: id });
  return { personChanged: before !== id };
}

export function updateAccount(id: string, patch: Partial<Account>) {
  change({ accounts: state.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const capital = (text: string) => (text ? text[0]!.toUpperCase() + text.slice(1) : text);

/** A person invited to the tenant: in the real product they get an e-mail link; here they can sign in at once. */
export function inviteAccount(input: { email: string; firstName?: string; lastName?: string }): Account | "exists" {
  const email = input.email.trim().toLowerCase();
  if (state.accounts.some((a) => a.email.toLowerCase() === email)) return "exists";
  const local = email.split("@")[0] ?? email;
  const [first = local, ...rest] = local.split(/[._-]+/);
  let id = `u-${slug(local) || "novi"}`;
  while (state.accounts.some((a) => a.id === id)) id += "x";
  const created: Account = {
    id,
    userName: local,
    email,
    firstName: input.firstName?.trim() || capital(first),
    lastName: input.lastName?.trim() || capital(rest.join(" ")),
    phoneNumber: null,
    isActive: true,
    emailConfirmed: true,
    workerId: null,
    roleIds: [],
    imageUrl: null,
    locale: null,
    twoFactorEnabled: false,
    job: "Novi uporabnik",
  };
  change({
    accounts: [...state.accounts, created],
    // A new member joins the default groups, as the framework does.
    groups: state.groups.map((g) => (g.isDefault ? { ...g, memberIds: [...g.memberIds, id] } : g)),
  });
  return created;
}

export function removeAccount(id: string) {
  change({
    accounts: state.accounts.filter((a) => a.id !== id),
    groups: state.groups.map((g) => ({ ...g, memberIds: g.memberIds.filter((m) => m !== id) })),
  });
}

export function setAccountRoles(id: string, roleIds: string[]) {
  updateAccount(id, { roleIds });
}

export function saveRole(input: { id?: string; name: string; description?: string }): Role {
  const existing = input.id ? roleById(input.id) : undefined;
  if (existing) {
    const next = { ...existing, name: input.name, description: input.description ?? existing.description };
    change({ roles: state.roles.map((r) => (r.id === existing.id ? next : r)) });
    return next;
  }
  const created: Role = { id: `r-${slug(input.name) || "nova"}-${state.roles.length + 1}`, name: input.name, description: input.description ?? "", permissions: [], isSystem: false };
  change({ roles: [...state.roles, created] });
  return created;
}

export function setRolePermissions(id: string, permissions: string[]) {
  const known = new Set(ALL_PERMISSIONS);
  change({ roles: state.roles.map((r) => (r.id === id ? { ...r, permissions: permissions.filter((p) => known.has(p)) } : r)) });
}

export function removeRole(id: string) {
  change({
    roles: state.roles.filter((r) => r.id !== id),
    accounts: state.accounts.map((a) => ({ ...a, roleIds: a.roleIds.filter((r) => r !== id) })),
    groups: state.groups.map((g) => ({ ...g, roleIds: g.roleIds.filter((r) => r !== id) })),
  });
}

export function saveGroup(id: string | null, input: { name: string; description?: string; isDefault?: boolean; roleIds?: string[] }): Group {
  const existing = id ? groupById(id) : undefined;
  if (existing) {
    const next: Group = { ...existing, name: input.name, description: input.description ?? existing.description, isDefault: input.isDefault ?? existing.isDefault, roleIds: input.roleIds ?? existing.roleIds };
    change({ groups: state.groups.map((g) => (g.id === existing.id ? next : g)) });
    return next;
  }
  const created: Group = {
    id: `g-${slug(input.name) || "nova"}-${state.groups.length + 1}`,
    name: input.name,
    description: input.description ?? "",
    isDefault: input.isDefault ?? false,
    isSystemGroup: false,
    roleIds: input.roleIds ?? [],
    memberIds: [],
    createdAt: new Date().toISOString(),
  };
  change({ groups: [...state.groups, created] });
  return created;
}

export function removeGroup(id: string) {
  change({ groups: state.groups.filter((g) => g.id !== id) });
}

export function setGroupMembers(id: string, memberIds: string[]) {
  change({ groups: state.groups.map((g) => (g.id === id ? { ...g, memberIds } : g)) });
}

// The first load writes the state and the signed-in worker, so the pages read the right "me" from the start.
persist();
