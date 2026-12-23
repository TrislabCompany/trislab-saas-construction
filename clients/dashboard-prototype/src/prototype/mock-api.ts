// The browser plays the backend. The dashboard's shell, settings and notifications call /bff and /api/v1 exactly as
// they do against the real host; this answers those calls from memory, so every one of their buttons works and the
// code that moves into the real dashboard is the same code. Nothing here is a contract: where the real API answers
// differently, the real API wins and this follows (docs/prototypes.md).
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

const UPLOAD_PATH = "/storage/mock-upload/";
// v2: a theme kept by the first prototype has the old colours.
const STATE_KEY = "tl.prototype.kept.v2";

type StoredFile = { id: string; name: string; contentType: string; sizeBytes: number; ownerType: string; dataUrl: string | null };
const files = new Map<string, StoredFile>();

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

function fileDto(id: string | undefined) {
  const file = id ? files.get(id) : undefined;
  return {
    id: file?.id ?? id ?? "",
    ownerType: file?.ownerType ?? "",
    ownerId: null,
    originalFileName: file?.name ?? "",
    contentType: file?.contentType ?? "",
    sizeBytes: file?.sizeBytes ?? 0,
    visibility: "Public",
    status: "Available",
    scanStatus: 0,
    createdAtUtc: new Date().toISOString(),
    publicUrl: file?.dataUrl ?? null,
    createdByUserId: prototypeUser.profile.id,
  };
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
  // Files: the three steps of an upload (a presigned address, the bytes, finalize), as the Files module does them.
  {
    method: "POST",
    pattern: /^\/api\/v1\/files\/upload-url$/,
    handle: ({ body }) => {
      const input = body as { fileName: string; contentType: string; sizeBytes: number; ownerType: string };
      const id = crypto.randomUUID();
      files.set(id, { id, name: input.fileName, contentType: input.contentType, sizeBytes: input.sizeBytes, ownerType: input.ownerType, dataUrl: null });
      return json({ fileAssetId: id, uploadUrl: `${UPLOAD_PATH}${id}`, requiredHeaders: {}, expiresAt: ago(-1) });
    },
  },
  { method: "POST", pattern: /^\/api\/v1\/files\/[^/]+\/finalize$/, handle: ({ url }) => json(fileDto(url.pathname.split("/").at(-2))) },
  { method: "GET", pattern: /^\/api\/v1\/files\/[^/]+$/, handle: ({ url }) => json(fileDto(url.pathname.split("/").at(-1))) },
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

/** The live and long-lived transports have no server here; the shell shows its offline state, as in its own tests. */
const refused = /^\/api\/v1\/(sse|realtime)\/|\/negotiate/;

/**
 * The bytes of an upload go to a presigned address with an XMLHttpRequest (for the progress bar). Here that address is
 * ours: the file is read and kept as a data address, which the finished upload then hands back as its public URL.
 */
function installMockUploads(): void {
  const RealXhr = window.XMLHttpRequest;
  class MockUploadXhr extends RealXhr {
    #target: string | null = null;
    override open(method: string, url: string | URL, ...rest: [boolean?, string?, string?]) {
      const address = String(url);
      this.#target = address.startsWith(UPLOAD_PATH) ? address : null;
      if (this.#target === null) super.open(method, url, ...(rest as [boolean, string?, string?]));
    }
    override setRequestHeader(name: string, value: string) {
      if (this.#target === null) super.setRequestHeader(name, value);
    }
    override send(body?: Document | XMLHttpRequestBodyInit | null) {
      if (this.#target === null) {
        super.send(body);
        return;
      }
      const id = this.#target.slice(UPLOAD_PATH.length);
      const blob = body as Blob;
      const reader = new FileReader();
      reader.onload = () => {
        const file = files.get(id);
        if (file) file.dataUrl = String(reader.result);
        Object.defineProperty(this, "status", { value: 200, configurable: true });
        this.upload.dispatchEvent(new ProgressEvent("progress", { lengthComputable: true, loaded: blob.size, total: blob.size }));
        this.dispatchEvent(new ProgressEvent("load"));
      };
      reader.onerror = () => this.dispatchEvent(new ProgressEvent("error"));
      reader.readAsDataURL(blob);
    }
    override abort() {
      if (this.#target === null) super.abort();
    }
  }
  window.XMLHttpRequest = MockUploadXhr;
}

export function installMockApi(): void {
  installMockUploads();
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
