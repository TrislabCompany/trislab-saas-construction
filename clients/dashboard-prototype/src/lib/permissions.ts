// The permissions of Construction. One business module has two: to open its pages (`View`) and to change its setup
// (`Manage`). The menu, the route guards and the roles of the tenant administrator's pages all read these names, so a
// page is never open to someone whose menu hides it. The names follow the framework's `Permissions.<Resource>.<Action>`.

export const MODULES = ["crm", "quotes", "construction", "schedule", "hrm", "assets", "finance"] as const;
export type ModuleId = (typeof MODULES)[number];

const RESOURCE: Record<ModuleId, string> = {
  crm: "Crm",
  quotes: "Quotes",
  construction: "Construction",
  schedule: "Schedule",
  hrm: "Hrm",
  assets: "Assets",
  finance: "Finance",
};

export const viewOf = (module: ModuleId) => `Permissions.${RESOURCE[module]}.View`;
export const manageOf = (module: ModuleId) => `Permissions.${RESOURCE[module]}.Manage`;

/** The module a menu address belongs to (`/hrm/hours` is `hrm`), or null for an address outside the modules. */
export function moduleOf(path: string): ModuleId | null {
  const first = path.split("/")[1];
  return (MODULES as readonly string[]).includes(first ?? "") ? (first as ModuleId) : null;
}

/** The permission a menu address needs: the module's `Manage` for its setup page, else its `View`. */
export function permissionOf(path: string): string | undefined {
  const module = moduleOf(path);
  if (module === null) return undefined;
  return path.endsWith("/settings") ? manageOf(module) : viewOf(module);
}

/** What every member of the tenant holds, whatever the roles: their inbox, chat, files, the user pickers, their sessions. */
export const BASIC_PERMISSIONS = [
  "Permissions.Notifications.Inbox.View",
  "Permissions.Chat.Channels.View",
  "Permissions.Files.Upload",
  "Permissions.Users.View",
  "Permissions.Users.Pick",
  "Permissions.Sessions.View",
  "Permissions.Impersonation.Respond",
  "Permissions.Tenants.ViewTheme",
] as const;

/** What only a tenant administrator is given: the tenant's users, groups, roles, brand, billing and API keys. */
export const ADMIN_PERMISSIONS = [
  "Permissions.Users.Update",
  "Permissions.Groups.Update",
  "Permissions.Roles.Update",
  "Permissions.Sessions.ViewAll",
  "Permissions.Tenants.UpdateTheme",
  "Permissions.Billing.View",
  "Permissions.ServiceAccounts.View",
] as const;

export const MODULE_PERMISSIONS = MODULES.flatMap((m) => [viewOf(m), manageOf(m)]);

/** Every permission of the product, in the order the roles page lists them. */
export const ALL_PERMISSIONS: readonly string[] = [...MODULE_PERMISSIONS, ...ADMIN_PERMISSIONS, ...BASIC_PERMISSIONS];
