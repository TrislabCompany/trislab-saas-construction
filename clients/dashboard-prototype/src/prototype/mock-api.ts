// The browser plays the backend. The dashboard's shell, settings and notifications call /bff and /api/v1 exactly as
// they do against the real host; this answers those calls from memory, so every one of their buttons works and the
// code that moves into the real dashboard is the same code. Nothing here is a contract: where the real API answers
// differently, the real API wins and this follows (docs/prototypes.md).
import { fileRoutes, installMockApi as installBrowserApi, installMockUploads, type MockFiles } from "@trislabcompany/framework-ui-prototype";
import { prototypeUser, seedNotifications, type MockNotification } from "@/prototype/mock-data";
import { checkCredentials, currentAccount, effectiveRoles, effectivePermissions, signInAs, signedOut, updateAccount, type Account } from "@/prototype/access";
import { identityRoutes } from "@/prototype/mock-identity";
import { json, noContent, problem, sl, type Route } from "@/prototype/mock-http";

const SIGNED_IN_KEY = "tl.prototype.signed-in";

/** The profile of an account, in the shape the profile page reads. */
const profileOf = (a: Account) => ({
  id: a.id,
  userName: a.userName,
  email: a.email,
  firstName: a.firstName,
  lastName: a.lastName,
  phoneNumber: a.phoneNumber,
  isActive: a.isActive,
  emailConfirmed: a.emailConfirmed,
  twoFactorEnabled: a.twoFactorEnabled,
  imageUrl: a.imageUrl,
  locale: a.locale,
});

// v2: a theme kept by the first prototype has the old colours.
const STATE_KEY = "tl.prototype.kept.v2";

/** The uploaded files, shared by the three upload routes and the upload itself. */
const files: MockFiles = new Map();

// The palettes are data the theme endpoint returns, not styling: the values are those of src/styles/theme.css, so the
// Branding tab starts from the colours Construction really has.
const CONSTRUCTION_LIGHT = {
  primary: "#005387", // raw-color-allowed: the API's tenant palette, data and not styling
  secondary: "#14212B", // raw-color-allowed: the API's tenant palette, data and not styling
  tertiary: "#F9A800", // raw-color-allowed: the API's tenant palette, data and not styling
  background: "#FFFFFF", // raw-color-allowed: the API's tenant palette, data and not styling
  surface: "#FFFFFF", // raw-color-allowed: the API's tenant palette, data and not styling
  error: "#B0221B", // raw-color-allowed: the API's tenant palette, data and not styling
  warning: "#8F5B00", // raw-color-allowed: the API's tenant palette, data and not styling
  success: "#1D7A45", // raw-color-allowed: the API's tenant palette, data and not styling
  info: "#005387", // raw-color-allowed: the API's tenant palette, data and not styling
};
const CONSTRUCTION_DARK = {
  primary: "#7CC0EE", // raw-color-allowed: the API's tenant palette, data and not styling
  secondary: "#EEF3F6", // raw-color-allowed: the API's tenant palette, data and not styling
  tertiary: "#F9B83A", // raw-color-allowed: the API's tenant palette, data and not styling
  background: "#0F1820", // raw-color-allowed: the API's tenant palette, data and not styling
  surface: "#0F1820", // raw-color-allowed: the API's tenant palette, data and not styling
  error: "#FF8A7D", // raw-color-allowed: the API's tenant palette, data and not styling
  warning: "#F5B63A", // raw-color-allowed: the API's tenant palette, data and not styling
  success: "#5FC98B", // raw-color-allowed: the API's tenant palette, data and not styling
  info: "#7CC0EE", // raw-color-allowed: the API's tenant palette, data and not styling
};

const defaultTheme = () => ({
  lightPalette: CONSTRUCTION_LIGHT,
  darkPalette: CONSTRUCTION_DARK,
  brandAssets: { displayName: null as string | null, logoUrl: null as string | null, logoDarkUrl: null as string | null, faviconUrl: null as string | null },
  // `fontUrl` is new: the API needs it for a firm's own font file (docs/design-system.md, "What the framework needs").
  typography: { fontFamily: "Atkinson Hyperlegible Next", headingFontFamily: "Atkinson Hyperlegible Next", fontSizeBase: 16, lineHeightBase: 1.5, fontUrl: null as string | null },
  layout: { borderRadius: "8px", defaultElevation: 0 },
  isDefault: true,
});

// What a person or a tenant sets and expects to find again after a reload (the photo, the company name and logo) is
// kept in the browser. The example data of the screens is not: it starts over, so every walk-through starts alike.
const kept = (() => {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY) ?? "null") as { imageUrl?: string | null; theme?: ReturnType<typeof defaultTheme> } | null;
  } catch {
    return null;
  }
})();
function remember() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({ imageUrl: profile.imageUrl, theme }));
  } catch {
    // A full or blocked storage: the choice then lasts until the page is closed.
  }
}

let signedIn = sessionStorage.getItem(SIGNED_IN_KEY) !== "false";
let profile = profileOf(currentAccount());
/** Changes the signed-in person's profile, in the page's copy and in the tenant's list of people. */
function changeProfile(patch: Partial<typeof profile>) {
  profile = { ...profile, ...patch };
  updateAccount(profile.id, patch as Partial<Account>);
  profileVersion += 1;
}
let theme = kept?.theme ?? defaultTheme();
let profileVersion = 1;
let notifications: MockNotification[] = seedNotifications();
const sessionsOf = (a: Account) => [
  { id: "s-1", device: "Chrome on Linux", browser: "Chrome", browserVersion: "126", operatingSystem: "Linux", deviceType: "Desktop", ipAddress: "192.0.2.10", createdAt: ago(0, 2), lastActivityAt: ago(0, 0), expiresAt: ago(-30), isActive: true, isCurrentSession: true },
  { id: "s-2", device: "Safari on iPhone", browser: "Safari", browserVersion: "17", operatingSystem: "iOS", deviceType: "Mobile", ipAddress: "192.0.2.44", createdAt: ago(2), lastActivityAt: ago(0, 6), expiresAt: ago(-28), isActive: true, isCurrentSession: false },
].map((s) => ({ ...s, userId: a.id, userName: `${a.firstName} ${a.lastName}`, userEmail: a.email, osVersion: null }));
let sessions = sessionsOf(currentAccount());
let preferences = { ...prototypeUser.notificationPreferences };

const routes: Route[] = [
  { method: "GET", pattern: /^\/bff\/session$/, handle: () => json({ isSignedIn: signedIn, tenantSelection: null, twoFactorRequired: false }) },
  {
    method: "POST",
    pattern: /^\/bff\/logout$/,
    handle: () => {
      if (signedIn) signedOut();
      signedIn = false;
      sessionStorage.setItem(SIGNED_IN_KEY, "false");
      return noContent();
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/token\/(issue|select|switch)$/,
    handle: ({ url, body }) => {
      // The sign-in checks the account: the tenant's people, active, with the demo password. `select` and `switch`
      // only move a person who is signed in already.
      if (url.pathname.endsWith("/issue")) {
        const { email = "", password = "" } = (body ?? {}) as { email?: string; password?: string };
        const checked = checkCredentials(email, password);
        if (!checked.ok) {
          return problem(401, checked.reason === "inactive" ? "This account is switched off. Ask the tenant administrator." : "The e-mail or the password is wrong.");
        }
        const { personChanged } = signInAs(checked.account.id);
        profile = profileOf(checked.account);
        profileVersion += 1;
        sessions = sessionsOf(checked.account);
        // What "mine" means in the module pages is read once at start, so a different person starts the app again,
        // on the overview (the page they were on may not be theirs to open). The people and their access are kept.
        if (personChanged) window.setTimeout(() => window.location.replace("/overview"), 250);
      }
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
        roles: effectiveRoles(profile.id).map((r) => r.name),
        impersonation: null,
      }),
  },
  { method: "GET", pattern: /^\/api\/v1\/identity\/permissions$/, handle: () => json(effectivePermissions(profile.id)) },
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
      changeProfile({
        firstName: next.firstName ?? profile.firstName,
        lastName: next.lastName ?? profile.lastName,
        phoneNumber: next.phoneNumber ?? profile.phoneNumber,
        locale: next.locale ?? profile.locale,
      });
      return noContent();
    },
  },
  { method: "GET", pattern: /^\/api\/v1\/identity\/profile\/tenants$/, handle: () => json([]) },
  {
    // The photo of the person: the address of an uploaded file, or none.
    method: "PUT",
    pattern: /^\/api\/v1\/identity\/profile\/image$/,
    handle: ({ body }) => {
      changeProfile({ imageUrl: (body as { imageUrl?: string | null } | null)?.imageUrl ?? null });
      remember();
      return noContent();
    },
  },
  // Files: the three steps of an upload, as the Files module does them.
  ...fileRoutes(files),
  // The tenant's own branding: the name and logo at the top of the sidebar, and the colours.
  { method: "GET", pattern: /^\/api\/v1\/tenants\/theme$/, handle: () => json(theme) },
  {
    method: "PUT",
    pattern: /^\/api\/v1\/tenants\/theme$/,
    handle: ({ body }) => {
      theme = { ...(body as typeof theme), isDefault: false };
      remember();
      return noContent();
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/tenants\/theme\/reset$/,
    handle: () => {
      theme = defaultTheme();
      remember();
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
    // Any six digits are the right code in the prototype.
    handle: ({ body }) => {
      const ok = /^\d{6}$/.test(String((body as { code?: string } | null)?.code ?? ""));
      if (ok) profile = { ...profile, twoFactorEnabled: true };
      return json({ success: ok });
    },
  },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/2fa\/disable$/,
    handle: () => {
      profile = { ...profile, twoFactorEnabled: false };
      return json({ success: true });
    },
  },
  { method: "GET", pattern: /^\/api\/v1\/identity\/impersonation\/requests\/mine$/, handle: () => json([]) },
  { method: "POST", pattern: /^\/api\/v1\/identity\/change-password$/, handle: () => noContent() },
  { method: "GET", pattern: /^\/api\/v1\/identity\/sso-links$/, handle: () => json([]) },
  // TEMPORARY: not a list, so the API keys screen throws and shows that ci / ci turns red. Fixed in the next commit.
  { method: "GET", pattern: /^\/api\/v1\/identity\/service-accounts$/, handle: () => json({}) },
  // The signed-in devices of the person (the Security page): self-service, so no user id in the path.
  { method: "GET", pattern: /^\/api\/v1\/identity\/sessions\/me$/, handle: () => json(sessions) },
  {
    method: "POST",
    pattern: /^\/api\/v1\/identity\/sessions\/revoke-all$/,
    handle: () => {
      sessions = sessions.map((s) => (s.isCurrentSession ? s : { ...s, isActive: false }));
      return json({ revokedCount: 1 });
    },
  },
  {
    method: "DELETE",
    pattern: /^\/api\/v1\/identity\/sessions\/[^/]+$/,
    handle: ({ url }) => {
      const id = decodeURIComponent(url.pathname.split("/").at(-1) ?? "");
      sessions = sessions.map((s) => (s.id === id ? { ...s, isActive: false } : s));
      return noContent();
    },
  },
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

  // The tenant administrator's pages: users, roles, groups and what each may do.
  ...identityRoutes,

  // The company's brand colours are the product's, not the tenant's, in this product: nothing to read.
  { method: "GET", pattern: /^\/api\/v1\/translations\/overrides/, handle: () => json({}) },
];

function ago(days: number, hours = 0): string {
  return new Date(Date.now() - days * 86_400_000 - hours * 3_600_000).toISOString();
}

/**
 * Writes a `console.error` for a call that has no answer here, so the test of its screen fails (tests/screens.spec.ts).
 * While a call is on its way, `<html>` carries `data-mock-calls`, so a test can wait for a screen's calls to end.
 */
function reportUnanswered(): void {
  const answer = window.fetch.bind(window);
  let pending = 0;
  window.fetch = async (input, init) => {
    document.documentElement.dataset.mockCalls = String(++pending);
    try {
      const response = await answer(input, init);
      // The words of the framework's package for an address it has no route for.
      if (response.status === 404 && (await response.clone().text()).includes("is not part of the prototype")) {
        console.error(`mock-api: no answer for ${input instanceof Request ? input.url : String(input)}`);
      }
      return response;
    } finally {
      if (--pending === 0) delete document.documentElement.dataset.mockCalls;
    }
  };
}

/** Puts the mock in front of the page's `fetch` and file uploads. The live transports are refused, as with no server. */
export function installMockApi(): void {
  installMockUploads(files);
  installBrowserApi({ routes });
  reportUnanswered();
}
