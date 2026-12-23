// The Identity module's endpoints for the tenant administrator's pages (users, invitations, roles, groups, the permission
// catalog), answered from src/prototype/access.ts. The paths and shapes are those module-identity's pages call.
import {
  accountById,
  accounts,
  currentAccount,
  effectiveRoles,
  fullName,
  groupById,
  groups,
  inviteAccount,
  removeAccount,
  removeGroup,
  removeRole,
  roleById,
  roles,
  saveGroup,
  saveRole,
  setAccountRoles,
  setGroupMembers,
  setRolePermissions,
  updateAccount,
  wouldLockOut,
  type Account,
  type Group,
} from "@/prototype/access";
import { ADMIN_PERMISSIONS, ALL_PERMISSIONS, BASIC_PERMISSIONS, MODULES, type ModuleId } from "@/lib/permissions";
import { idAt, json, noContent, paged, problem, sl, type Route } from "@/prototype/mock-http";
import { queryClient } from "@/lib/query-client";

const MODULE_TITLE: Record<ModuleId, { en: string; sl: string }> = {
  crm: { en: "Customers", sl: "Stranke" },
  quotes: { en: "Quotes", sl: "Ponudbe" },
  construction: { en: "Construction", sl: "Gradnja" },
  schedule: { en: "Schedule", sl: "Terminski plan" },
  hrm: { en: "HR", sl: "Kadri" },
  assets: { en: "Assets", sl: "Sredstva" },
  finance: { en: "Finance", sl: "Finance" },
};

const FIXED_DESCRIPTION: Record<string, { en: string; sl: string }> = {
  "Permissions.Users.Update": { en: "Invite people, switch accounts on and off and give roles", sl: "Vabi osebe, vklaplja in izklaplja račune ter daje vloge" },
  "Permissions.Groups.Update": { en: "Create groups and choose who is in them", sl: "Ustvarja skupine in izbira njihove člane" },
  "Permissions.Roles.Update": { en: "Create roles and choose their permissions", sl: "Ustvarja vloge in izbira njihove pravice" },
  "Permissions.Sessions.ViewAll": { en: "See and end every sign-in of the company", sl: "Vidi in konča vse prijave v podjetju" },
  "Permissions.Tenants.UpdateTheme": { en: "Change the company's name, logo and colours", sl: "Spreminja ime, logotip in barve podjetja" },
  "Permissions.Billing.View": { en: "See the subscription and its invoices", sl: "Vidi naročnino in njene račune" },
  "Permissions.ServiceAccounts.View": { en: "See and make API keys", sl: "Vidi in ustvarja ključe API" },
  "Permissions.Notifications.Inbox.View": { en: "Read their own notifications", sl: "Bere lastna obvestila" },
  "Permissions.Chat.Channels.View": { en: "Use chat", sl: "Uporablja klepet" },
  "Permissions.Files.Upload": { en: "Upload files", sl: "Nalaga datoteke" },
  "Permissions.Users.View": { en: "See who is in the company", sl: "Vidi, kdo je v podjetju" },
  "Permissions.Users.Pick": { en: "Pick a person in a list", sl: "Izbere osebo s seznama" },
  "Permissions.Sessions.View": { en: "See their own sign-ins", sl: "Vidi lastne prijave" },
  "Permissions.Impersonation.Respond": { en: "Answer a request to look at their account", sl: "Odgovori na prošnjo za vpogled v svoj račun" },
  "Permissions.Tenants.ViewTheme": { en: "See the company's brand", sl: "Vidi podobo podjetja" },
};

function describePermission(name: string): string {
  const fixed = FIXED_DESCRIPTION[name];
  if (fixed) return sl() ? fixed.sl : fixed.en;
  const [, resource, action] = name.split(".");
  const module = MODULES.find((m) => m === (resource ?? "").toLowerCase());
  if (!module) return name;
  const title = MODULE_TITLE[module];
  if (action === "View") return sl() ? `Odpre module ${title.sl} in vidi njegove podatke` : `Open the ${title.en} module and see its data`;
  return sl() ? `Spreminja nastavitve modula ${title.sl}` : `Change the setup of the ${title.en} module`;
}

const catalog = () =>
  ALL_PERMISSIONS.map((name) => {
    const parts = name.split(".");
    return {
      name,
      description: describePermission(name),
      resource: parts.slice(1, -1).join("."),
      action: parts.at(-1) ?? "",
      isBasic: (BASIC_PERMISSIONS as readonly string[]).includes(name),
      isRoot: (ADMIN_PERMISSIONS as readonly string[]).includes(name),
    };
  });

const userDto = (a: Account) => ({
  id: a.id,
  userName: a.userName,
  firstName: a.firstName,
  lastName: a.lastName,
  email: a.email,
  isActive: a.isActive,
  emailConfirmed: a.emailConfirmed,
  isLocked: false,
  phoneNumber: a.phoneNumber,
  imageUrl: a.imageUrl,
  twoFactorEnabled: a.twoFactorEnabled,
  locale: a.locale,
});

const roleDto = (id: string) => {
  const r = roleById(id);
  return r ? { id: r.id, name: r.name, description: r.description, permissions: r.permissions } : null;
};

const groupDto = (g: Group) => ({
  id: g.id,
  name: g.name,
  description: g.description,
  isDefault: g.isDefault,
  isSystemGroup: g.isSystemGroup,
  memberCount: g.memberIds.length,
  roleIds: g.roleIds,
  roleNames: g.roleIds.map((r) => roleById(r)?.name ?? "").filter(Boolean),
  createdAt: g.createdAt,
});

const lockOut = () => problem(400, "This would take away your own access to these pages. Sign in as another administrator to do it.");
const notFound = (what: string) => problem(404, `${what} does not exist.`);
const text = (body: unknown, key: string) => String((body as Record<string, unknown> | null)?.[key] ?? "").trim();

const invitations: Array<{ id: string; email: string; status: string; createdOnUtc: string; expiresOnUtc: string; acceptedOnUtc: string | null; revokedOnUtc: string | null }> = [];

export const identityRoutes: Route[] = [
  // Users
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/users\/search$/,
    handle: ({ url }) => {
      const q = url.searchParams;
      const needle = (q.get("Search") ?? "").trim().toLowerCase();
      const active = q.get("IsActive");
      const confirmed = q.get("EmailConfirmed");
      const roleId = q.get("RoleId");
      const found = accounts()
        .filter((a) => needle === "" || `${fullName(a)} ${a.email} ${a.userName}`.toLowerCase().includes(needle))
        .filter((a) => active === null || a.isActive === (active === "true"))
        .filter((a) => confirmed === null || a.emailConfirmed === (confirmed === "true"))
        .filter((a) => !roleId || effectiveRoles(a.id).some((r) => r.id === roleId))
        .sort((a, b) => fullName(a).localeCompare(fullName(b), "sl"));
      return json(paged(found.map(userDto), url));
    },
  },
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/users\/lookup$/,
    handle: ({ url }) => {
      const needle = (url.searchParams.get("search") ?? "").trim().toLowerCase();
      const ids = url.searchParams.getAll("ids");
      const limit = Number(url.searchParams.get("limit") ?? 20);
      const found = accounts()
        .filter((a) => a.isActive)
        .filter((a) => (ids.length > 0 ? ids.includes(a.id) : needle !== "" && `${fullName(a)} ${a.userName}`.toLowerCase().includes(needle)))
        .slice(0, limit)
        .map((a) => ({ id: a.id, userName: a.userName, firstName: a.firstName, lastName: a.lastName, imageUrl: a.imageUrl }));
      return json(found);
    },
  },
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/users\/[^/]+$/,
    handle: ({ url }) => {
      const a = accountById(idAt(url, 0));
      return a ? json(userDto(a)) : notFound("The user");
    },
  },
  {
    method: "PATCH",
    pattern: /^\/api\/v1\/identity\/users\/[^/]+$/,
    handle: ({ url, body }) => {
      const id = idAt(url, 0);
      const activate = Boolean((body as { activateUser?: boolean } | null)?.activateUser);
      if (!accountById(id)) return notFound("The user");
      if (id === currentAccount().id && !activate) return problem(400, "You cannot switch off the account you are signed in with.");
      updateAccount(id, { isActive: activate });
      return noContent();
    },
  },
  {
    method: "DELETE",
    pattern: /^\/api\/v1\/identity\/users\/[^/]+$/,
    handle: ({ url }) => {
      const id = idAt(url, 0);
      if (!accountById(id)) return notFound("The user");
      if (id === currentAccount().id) return problem(400, "You cannot delete the account you are signed in with.");
      removeAccount(id);
      return noContent();
    },
  },
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/users\/[^/]+\/roles$/,
    handle: ({ url }) => {
      const a = accountById(idAt(url, 1));
      if (!a) return notFound("The user");
      return json(roles().map((r) => ({ roleId: r.id, roleName: r.name, description: r.description, enabled: a.roleIds.includes(r.id) })));
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/users\/[^/]+\/roles$/,
    handle: ({ url, body }) => {
      const id = idAt(url, 1);
      if (!accountById(id)) return notFound("The user");
      const given = ((body as { userRoles?: Array<{ roleId: string; enabled: boolean }> } | null)?.userRoles ?? []).filter((r) => r.enabled).map((r) => r.roleId);
      if (wouldLockOut((s) => ({ ...s, accounts: s.accounts.map((a) => (a.id === id ? { ...a, roleIds: given } : a)) }))) return lockOut();
      setAccountRoles(id, given);
      return json("User roles updated.");
    },
  },
  { method: "POST", pattern: /^\/api\/v1\/identity\/users\/[^/]+\/resend-confirmation-email$/, handle: () => noContent() },
  { method: "GET", pattern: /^\/api\/v1\/identity\/users\/[^/]+\/sessions$/, handle: () => json([]) },
  { method: "POST", pattern: /^\/api\/v1\/identity\/users\/[^/]+\/sessions\/revoke-all$/, handle: () => json({ revokedCount: 0 }) },
  { method: "DELETE", pattern: /^\/api\/v1\/identity\/users\/[^/]+\/sessions\/[^/]+$/, handle: () => noContent() },

  // Invitations: in the product an e-mail link; here the invited person can sign in at once (the sign-in page lists them).
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/invitations$/,
    handle: ({ body }) => {
      const email = text(body, "email");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return problem(400, "The e-mail address is not valid.");
      const made = inviteAccount({ email, firstName: text(body, "firstName"), lastName: text(body, "lastName") });
      if (made === "exists") return problem(409, "This person is in the company already.");
      const now = new Date().toISOString();
      invitations.unshift({ id: crypto.randomUUID(), email, status: "Accepted", createdOnUtc: now, expiresOnUtc: now, acceptedOnUtc: now, revokedOnUtc: null });
      // The page refreshes the invitations it shows; the person is a user at once here, so the list of users is stale.
      void queryClient.invalidateQueries({ queryKey: ["identity", "users"] });
      return noContent();
    },
  },
  { method: "GET", pattern: /^\/api\/v1\/identity\/invitations$/, handle: ({ url }) => json(paged(invitations, url)) },
  { method: "DELETE", pattern: /^\/api\/v1\/identity\/invitations\/[^/]+$/, handle: () => noContent() },
  { method: "GET", pattern: /^\/api\/v1\/identity\/impersonation\/requests$/, handle: () => json([]) },

  // Roles and the permissions they carry
  { method: "GET", pattern: /^\/api\/v1\/identity\/permissions\/catalog$/, handle: () => json(catalog()) },
  { method: "GET", pattern: /^\/api\/v1\/identity\/roles$/, handle: ({ url }) => json(paged(roles().map((r) => roleDto(r.id)), url)) },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/roles$/,
    handle: ({ body }) => {
      const name = text(body, "name");
      if (name === "") return problem(400, "A role needs a name.");
      const id = text(body, "id");
      if (roles().some((r) => r.name.toLowerCase() === name.toLowerCase() && r.id !== id)) return problem(409, "A role with this name exists already.");
      const saved = saveRole({ id: id || undefined, name, description: text(body, "description") });
      return json(roleDto(saved.id));
    },
  },
  {
    method: "DELETE",
    pattern: /^\/api\/v1\/identity\/roles\/[^/]+$/,
    handle: ({ url }) => {
      const role = roleById(idAt(url, 0));
      if (!role) return notFound("The role");
      if (role.isSystem) return problem(400, "The owner role is part of the product and cannot be deleted.");
      removeRole(role.id);
      return noContent();
    },
  },
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/[^/]+\/permissions$/,
    handle: ({ url }) => {
      const role = roleDto(idAt(url, 1));
      return role ? json(role) : notFound("The role");
    },
  },
  {
    method: "PUT",
    pattern: /^\/api\/v1\/identity\/[^/]+\/permissions$/,
    handle: ({ url, body }) => {
      const role = roleById(idAt(url, 1));
      if (!role) return notFound("The role");
      if (role.isSystem) return problem(400, "The owner role always has every permission.");
      setRolePermissions(role.id, ((body as { permissions?: string[] } | null)?.permissions ?? []).map(String));
      return json("Role permissions updated.");
    },
  },

  // Groups
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/groups$/,
    handle: ({ url }) => {
      const needle = (url.searchParams.get("search") ?? "").trim().toLowerCase();
      return json(groups().filter((g) => needle === "" || g.name.toLowerCase().includes(needle)).map(groupDto));
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/groups$/,
    handle: ({ body }) => {
      const name = text(body, "name");
      if (name === "") return problem(400, "A group needs a name.");
      if (groups().some((g) => g.name.toLowerCase() === name.toLowerCase())) return problem(409, "A group with this name exists already.");
      const input = body as { description?: string; isDefault?: boolean; roleIds?: string[] };
      return json(groupDto(saveGroup(null, { name, description: input.description, isDefault: input.isDefault, roleIds: input.roleIds })));
    },
  },
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/groups\/[^/]+$/,
    handle: ({ url }) => {
      const g = groupById(idAt(url, 0));
      return g ? json(groupDto(g)) : notFound("The group");
    },
  },
  {
    method: "PUT",
    pattern: /^\/api\/v1\/identity\/groups\/[^/]+$/,
    handle: ({ url, body }) => {
      const g = groupById(idAt(url, 0));
      if (!g) return notFound("The group");
      const name = text(body, "name");
      if (name === "") return problem(400, "A group needs a name.");
      const input = body as { description?: string; isDefault?: boolean; roleIds?: string[] };
      if (input.roleIds && wouldLockOut((s) => ({ ...s, groups: s.groups.map((x) => (x.id === g.id ? { ...x, roleIds: input.roleIds ?? [] } : x)) }))) return lockOut();
      return json(groupDto(saveGroup(g.id, { name, description: input.description, isDefault: input.isDefault, roleIds: input.roleIds })));
    },
  },
  {
    method: "DELETE",
    pattern: /^\/api\/v1\/identity\/groups\/[^/]+$/,
    handle: ({ url }) => {
      const g = groupById(idAt(url, 0));
      if (!g) return notFound("The group");
      if (g.isSystemGroup) return problem(400, "This group is part of the product and cannot be deleted.");
      if (wouldLockOut((s) => ({ ...s, groups: s.groups.filter((x) => x.id !== g.id) }))) return lockOut();
      removeGroup(g.id);
      return noContent();
    },
  },
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/groups\/[^/]+\/members$/,
    handle: ({ url }) => {
      const g = groupById(idAt(url, 1));
      if (!g) return notFound("The group");
      return json(
        g.memberIds
          .map((id) => accountById(id))
          .filter((a): a is Account => a !== undefined)
          .map((a) => ({ userId: a.id, userName: a.userName, email: a.email, firstName: a.firstName, lastName: a.lastName, addedAt: g.createdAt, addedBy: "Luka Kranjc" })),
      );
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/groups\/[^/]+\/members$/,
    handle: ({ url, body }) => {
      const g = groupById(idAt(url, 1));
      if (!g) return notFound("The group");
      const wanted = ((body as { userIds?: string[] } | null)?.userIds ?? []).filter((id) => accountById(id));
      const already = wanted.filter((id) => g.memberIds.includes(id));
      const added = wanted.filter((id) => !g.memberIds.includes(id));
      setGroupMembers(g.id, [...g.memberIds, ...added]);
      return json({ addedCount: added.length, alreadyMemberUserIds: already });
    },
  },
  {
    method: "DELETE",
    pattern: /^\/api\/v1\/identity\/groups\/[^/]+\/members\/[^/]+$/,
    handle: ({ url }) => {
      const g = groupById(idAt(url, 2));
      if (!g) return notFound("The group");
      const leaving = idAt(url, 0);
      if (wouldLockOut((s) => ({ ...s, groups: s.groups.map((x) => (x.id === g.id ? { ...x, memberIds: x.memberIds.filter((m) => m !== leaving) } : x)) }))) return lockOut();
      setGroupMembers(g.id, g.memberIds.filter((id) => id !== leaving));
      return noContent();
    },
  },
];
