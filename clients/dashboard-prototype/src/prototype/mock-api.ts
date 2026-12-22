// The browser plays the backend. The dashboard's shell, settings and notifications call /bff and /api/v1 exactly as
// they do against the real host; this answers those calls from memory, so every one of their buttons works and the
// code that moves into the real dashboard is the same code. Nothing here is a contract: where the real API answers
// differently, the real API wins and this follows (docs/prototypes.md).
import { prototypeUser, seedNotifications, type MockNotification } from "@/prototype/mock-data";

type Handler = (request: { url: URL; body: unknown; headers: Headers }) => Response | Promise<Response>;
type Route = { method: string; pattern: RegExp; handle: Handler };

const SIGNED_IN_KEY = "tl.prototype.signed-in";

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    status: 200,
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
const noContent = () => new Response(null, { status: 204 });
const problem = (status: number, detail: string) =>
  new Response(JSON.stringify({ type: `https://httpstatuses.io/${status}`, title: "Not in the prototype", status, detail }), {
    status,
    headers: { "Content-Type": "application/problem+json" },
  });

/** The language on screen, so the notifications a server would send arrive in it. */
const sl = () => document.documentElement.lang.toLowerCase().startsWith("sl");

const permissions = [
  "Permissions.Notifications.Inbox.View",
  "Permissions.Chat.Channels.View",
  "Permissions.Billing.View",
  "Permissions.Impersonation.Respond",
  "Permissions.Files.Upload",
  "Permissions.Users.View",
  "Permissions.Sessions.View",
];

let signedIn = sessionStorage.getItem(SIGNED_IN_KEY) !== "false";
let profile = { ...prototypeUser.profile };
let profileVersion = 1;
let notifications: MockNotification[] = seedNotifications();
let preferences = { ...prototypeUser.notificationPreferences };

const routes: Route[] = [
  { method: "GET", pattern: /^\/bff\/session$/, handle: () => json({ isSignedIn: signedIn, tenantSelection: null, twoFactorRequired: false }) },
  {
    method: "POST",
    pattern: /^\/bff\/logout$/,
    handle: () => {
      signedIn = false;
      sessionStorage.setItem(SIGNED_IN_KEY, "false");
      return noContent();
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/token\/(issue|select|switch)$/,
    handle: () => {
      signedIn = true;
      sessionStorage.setItem(SIGNED_IN_KEY, "true");
      return json({ tenant: prototypeUser.tenant, tenantSelectionRequired: false });
    },
  },
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/me$/,
    handle: () =>
      json({
        id: profile.id,
        tenantId: prototypeUser.tenant,
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        displayName: `${profile.firstName} ${profile.lastName}`.trim(),
        imageUrl: profile.imageUrl,
        locale: profile.locale,
        roles: ["Owner"],
        impersonation: null,
      }),
  },
  { method: "GET", pattern: /^\/api\/v1\/identity\/permissions$/, handle: () => json(permissions) },
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/profile$/,
    handle: () => json(profile, { headers: { ETag: `"v${profileVersion}"` } }),
  },
  {
    method: "PUT",
    pattern: /^\/api\/v1\/identity\/profile$/,
    handle: ({ body }) => {
      const next = body as Partial<typeof profile>;
      profile = {
        ...profile,
        firstName: next.firstName ?? profile.firstName,
        lastName: next.lastName ?? profile.lastName,
        phoneNumber: next.phoneNumber ?? profile.phoneNumber,
        locale: next.locale ?? profile.locale,
      };
      profileVersion += 1;
      return noContent();
    },
  },
  { method: "GET", pattern: /^\/api\/v1\/identity\/profile\/tenants$/, handle: () => json([]) },
  {
    // The photo the person chose, kept as a local address for as long as the page is open.
    method: "POST",
    pattern: /^\/api\/v1\/identity\/profile\/image$/,
    handle: ({ body }) => {
      if (body instanceof FormData) {
        const file = [...body.values()].find((value): value is File => value instanceof File);
        if (file) profile = { ...profile, imageUrl: URL.createObjectURL(file) };
      }
      profileVersion += 1;
      return noContent();
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/2fa\/enroll$/,
    handle: () => json({ sharedKey: "JBSWY3DPEHPK3PXP", authenticatorUri: "otpauth://totp/Construction:marko%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Construction" }),
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/2fa\/verify$/,
    handle: () => {
      profile = { ...profile, twoFactorEnabled: true };
      return json({ recoveryCodes: ["8f3k-2m9d", "q7x1-p4ws", "b6zn-81vc", "d2hr-k5ty", "m9ae-3jfu", "w4lc-7gxo"] });
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/2fa\/disable$/,
    handle: () => {
      profile = { ...profile, twoFactorEnabled: false };
      return noContent();
    },
  },
  { method: "GET", pattern: /^\/api\/v1\/identity\/impersonation\/requests\/mine$/, handle: () => json([]) },
  { method: "POST", pattern: /^\/api\/v1\/identity\/change-password$/, handle: () => noContent() },
  { method: "GET", pattern: /^\/api\/v1\/identity\/sso-links$/, handle: () => json([]) },
  {
    method: "GET",
    pattern: /^\/api\/v1\/identity\/users\/[^/]+\/sessions$/,
    handle: () =>
      json([
        { id: "s-1", device: "Chrome on Linux", ipAddress: "192.0.2.10", createdAtUtc: ago(0, 2), lastSeenAtUtc: ago(0, 0), isCurrent: true },
        { id: "s-2", device: "Safari on iPhone", ipAddress: "192.0.2.44", createdAtUtc: ago(2), lastSeenAtUtc: ago(0, 6), isCurrent: false },
      ]),
  },
  { method: "DELETE", pattern: /^\/api\/v1\/identity\/users\/[^/]+\/sessions\/[^/]+$/, handle: () => noContent() },
  { method: "POST", pattern: /^\/api\/v1\/identity\/users\/[^/]+\/sessions\/revoke-all$/, handle: () => json({ revokedCount: 1 }) },
  {
    method: "GET",
    pattern: /^\/api\/v1\/tenants\/me\/status$/,
    handle: () =>
      json({
        id: prototypeUser.tenant,
        name: prototypeUser.company,
        isActive: true,
        validUpto: new Date(Date.now() + 365 * 86_400_000).toISOString(),
        hasConnectionString: false,
        adminEmail: profile.email,
        issuer: null,
        plan: "Scale",
        expiryState: "Active",
        graceEndsUtc: new Date(Date.now() + 372 * 86_400_000).toISOString(),
      }),
  },
  { method: "GET", pattern: /^\/api\/v1\/chat\/channels/, handle: () => json([]) },

  // Notifications: the bell and the settings page.
  {
    method: "GET",
    pattern: /^\/api\/v1\/notifications\/unread-count$/,
    handle: () => json(notifications.filter((n) => n.readAtUtc === null).length),
  },
  {
    method: "GET",
    pattern: /^\/api\/v1\/notifications\/?$/,
    handle: ({ url }) => {
      const unreadOnly = url.searchParams.get("unreadOnly") === "true";
      return json(
        notifications
          .filter((n) => !unreadOnly || n.readAtUtc === null)
          .map((n) => ({
            id: n.id,
            type: n.type,
            title: sl() ? n.title.sl : n.title.en,
            body: sl() ? n.body.sl : n.body.en,
            link: n.link,
            source: n.source,
            metadataJson: "{}",
            readAtUtc: n.readAtUtc,
            createdAtUtc: n.createdAtUtc,
          })),
      );
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/notifications\/read-all$/,
    handle: () => {
      const now = new Date().toISOString();
      const updated = notifications.filter((n) => n.readAtUtc === null).length;
      notifications = notifications.map((n) => ({ ...n, readAtUtc: n.readAtUtc ?? now }));
      return json({ updated });
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/notifications\/([^/]+)\/read$/,
    handle: ({ url }) => {
      const id = decodeURIComponent(url.pathname.split("/").at(-2) ?? "");
      notifications = notifications.map((n) => (n.id === id ? { ...n, readAtUtc: n.readAtUtc ?? new Date().toISOString() } : n));
      return noContent();
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/notifications\/test$/,
    handle: () => {
      notifications = [
        {
          id: `n-test-${Date.now()}`,
          type: "test",
          title: { en: "A test notification", sl: "Preizkusno obvestilo" },
          body: { en: "This is how a notification looks in your inbox.", sl: "Tako je videti obvestilo v vašem nabiralniku." },
          link: null,
          source: "construction",
          readAtUtc: null,
          createdAtUtc: new Date().toISOString(),
        },
        ...notifications,
      ];
      return noContent();
    },
  },
  { method: "GET", pattern: /^\/api\/v1\/notifications\/preferences$/, handle: () => json(preferences) },
  {
    method: "PUT",
    pattern: /^\/api\/v1\/notifications\/preferences$/,
    handle: ({ body }) => {
      preferences = { ...preferences, ...(body as Partial<typeof preferences>) };
      return json(preferences);
    },
  },

  // The company's brand colours are the product's, not the tenant's, in this product: nothing to read.
  { method: "GET", pattern: /^\/api\/v1\/translations\/overrides/, handle: () => json({}) },
];

function ago(days: number, hours = 0): string {
  return new Date(Date.now() - days * 86_400_000 - hours * 3_600_000).toISOString();
}

/** The live and long-lived transports have no server here; the shell shows its offline state, as in its own tests. */
const refused = /^\/api\/v1\/(sse|realtime)\/|\/negotiate/;

export function installMockApi(): void {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url, window.location.origin);
    const handled = url.origin === window.location.origin && (url.pathname.startsWith("/api/") || url.pathname.startsWith("/bff/"));
    if (!handled) return realFetch(input, init);
    if (refused.test(url.pathname)) throw new TypeError("No live connection in the prototype");
    const route = routes.find((r) => r.method === request.method && r.pattern.test(url.pathname));
    if (!route) return problem(404, `${request.method} ${url.pathname} is not part of the prototype.`);
    let body: unknown;
    if (request.headers.get("Content-Type")?.startsWith("multipart/")) {
      body = await request.formData();
    } else {
      const text = await request.text();
      try {
        body = text ? JSON.parse(text) : undefined;
      } catch {
        body = text;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
    return route.handle({ url, body, headers: request.headers });
  };
}
