import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { ParseKeys } from "i18next";
import {
  Building2,
  Check,
  ChevronsUpDown,
  KeyRound,
  Languages,
  LogOut,
  Monitor,
  Moon,
  Search,
  Settings as SettingsIcon,
  Sun,
  UserRound,
} from "lucide-react";
import { useCommandPalette } from "@/components/command-palette/command-palette-context";
import { MobileNavTrigger } from "@/components/layout/mobile-nav";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar } from "@/components/ui/avatar";
import { getMyProfileWithETag, updateMyProfile } from "@/api/identity";
import { getMyTenants } from "@/auth/api";
import { apiFetch } from "@/lib/api-client";
import { formatNumber } from "@/lib/list-helpers";
import i18n, { changeLanguage, SUPPORTED } from "@/i18n";
import { useAuth } from "@/auth/use-auth";
import { useSseStatus } from "@/sse/sse-context";
import { useTheme } from "@/components/theme/theme-context";
import { cn } from "@/lib/cn";

// The dashboard's top bar (clients/dashboard/src/components/layout/topbar.tsx) with one change: under the name it shows
// what the person is in the firm, their roles (Owner, Site foreman), and not the tenant's technical name ("kranjc"),
// which was the same for everybody. The sign-out dialog shows the same. Everything else is the dashboard's own.

function initialsOf(name?: string | null): string {
  if (!name) return "U";
  const parts = name.split(/\s+/).filter((w) => w.length > 0 && !w.endsWith("."));
  if (parts.length === 0) return name[0]?.toUpperCase() ?? "U";
  return parts
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function SquareUserAvatar({ src, name }: { src?: string | null; name?: string | null }) {
  // Keyed by the src that failed, so a new src resets it without an effect.
  const [failedSrc, setFailedSrc] = useState<string | null | undefined>(null);
  const failed = Boolean(src) && failedSrc === src;
  const showImage = Boolean(src) && !failed;
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg",
        "bg-primary/15 text-[var(--color-primary)]",
        "font-display text-[11px] font-bold tracking-tight",
      )}
    >
      {showImage ? <img src={src ?? undefined} alt="" onError={() => setFailedSrc(src)} className="size-full object-cover" /> : initialsOf(name)}
    </span>
  );
}

function ThemeMenuItem({
  icon: Icon,
  label,
  active,
  onSelect,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <DropdownMenuItem onSelect={onSelect} className="!my-0 flex cursor-pointer items-center gap-2.5 rounded-md !px-2.5 !py-1.5">
      <Icon className="size-3.5 shrink-0 text-[var(--color-muted-foreground)]" />
      <span className="flex-1 text-[12.5px] font-medium text-[var(--color-foreground)]">{label}</span>
      {active && <Check className="size-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden />}
    </DropdownMenuItem>
  );
}

const LANGUAGE_LABEL_KEYS = {
  "en-US": "language.enUS",
  "sl-SI": "language.slSI",
} as const satisfies Record<(typeof SUPPORTED)[number], ParseKeys<"common">>;

/** Language-pick row: keeps the menu open on select so the section label re-localizes in place. */
function LanguageMenuItem({ label, active, onSelect }: { label: string; active: boolean; onSelect: () => void }) {
  return (
    <DropdownMenuItem
      onSelect={(e) => {
        e.preventDefault();
        onSelect();
      }}
      className="!my-0 flex cursor-pointer items-center gap-2.5 rounded-md !px-2.5 !py-1.5"
    >
      <Languages className="size-3.5 shrink-0 text-[var(--color-muted-foreground)]" />
      <span className="flex-1 text-[12.5px] font-medium text-[var(--color-foreground)]">{label}</span>
      {active && <Check className="size-3.5 shrink-0 text-[var(--color-primary)]" aria-hidden />}
    </DropdownMenuItem>
  );
}

function SimpleMenuItem({ icon: Icon, label, onSelect }: { icon: React.ComponentType<{ className?: string }>; label: string; onSelect: () => void }) {
  return (
    <DropdownMenuItem onSelect={onSelect} className="!my-0 flex cursor-pointer items-center gap-2.5 rounded-md !px-2.5 !py-1.5">
      <Icon className="size-3.5 shrink-0 text-[var(--color-muted-foreground)]" />
      <span className="text-[12.5px] font-medium text-[var(--color-foreground)]">{label}</span>
    </DropdownMenuItem>
  );
}

export function Topbar() {
  const { user, logout, impersonation, switchTenant } = useAuth();
  const { t } = useTranslation();
  const { data: profile } = useQuery({
    queryKey: ["identity", "me"],
    queryFn: getMyProfileWithETag,
    staleTime: 5 * 60 * 1000,
  });
  const avatarUrl = profile?.profile.imageUrl ?? null;
  const queryClient = useQueryClient();

  // The person's roles, as the server names them: given to them or by their groups. They follow a change of roles and a
  // change of person (the key holds the person), so the caption is never one person's under another's name.
  const rolesQuery = useQuery({
    queryKey: ["identity", "my-roles", user?.id, user?.permissions.length],
    queryFn: async () => (await apiFetch<{ roles?: string[] }>("/api/v1/identity/me")).roles ?? [],
    enabled: !!user,
    staleTime: 60_000,
  });
  const roleCaption = (rolesQuery.data ?? []).join(" · ") || t("profile.noRole");

  const isImpersonating = impersonation !== null;

  const languageChosenThisSession = useRef(false);
  const persistedLocale = isImpersonating ? undefined : profile?.profile.locale;
  useEffect(() => {
    if (languageChosenThisSession.current) return;
    if (persistedLocale && persistedLocale !== i18n.resolvedLanguage) {
      void changeLanguage(persistedLocale).catch((error: unknown) => {
        console.warn(`[i18n] could not load the ${persistedLocale} catalog from the profile.`, error);
      });
    }
  }, [persistedLocale]);

  const { status: sseStatus, eventCount } = useSseStatus();
  const { mode, setMode } = useTheme();
  const { setOpen: setPaletteOpen } = useCommandPalette();
  const navigate = useNavigate();

  const tenantsQuery = useQuery({
    queryKey: ["identity", "my-tenants", user?.id],
    queryFn: getMyTenants,
    enabled: !!user && !impersonation,
    staleTime: 5 * 60_000,
  });
  const myTenants = tenantsQuery.data ?? [];
  const switchMutation = useMutation({
    mutationFn: (tenant: string) => switchTenant({ tenant, setDefault: false }),
    onSuccess: () => navigate("/"),
    onError: () => toast.error(t("tenantSwitch.failed")),
  });
  const [confirmOpen, setConfirmOpen] = useState(false);

  const updateProfile = useMutation({
    mutationFn: async (locale: string) => {
      const { profile: current, etag } = await getMyProfileWithETag();
      await updateMyProfile({ profile: current, expectedETag: etag, firstName: null, lastName: null, phoneNumber: null, locale });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["identity", "me"] });
    },
    onError: () => {
      toast.error(t("language.saveFailed"), { description: t("language.saveFailedDetail") });
    },
  });

  const onSelectLanguage = (tag: string) => {
    const chosenBefore = languageChosenThisSession.current;
    languageChosenThisSession.current = true;
    changeLanguage(tag).then(
      (applied) => {
        if (applied && !isImpersonating) updateProfile.mutate(tag);
      },
      (error: unknown) => {
        languageChosenThisSession.current = chosenBefore;
        console.warn(`[i18n] could not load the ${tag} catalog; staying on ${i18n.resolvedLanguage}.`, error);
        toast.error(t("language.loadFailed"), { description: t("language.loadFailedDetail") });
      },
    );
  };

  const onConfirmSignOut = () => {
    setConfirmOpen(false);
    logout();
  };

  const presence = (() => {
    if (sseStatus === "connected") {
      return { color: "var(--color-success)", text: t("presence.connected", { count: eventCount, formatted: formatNumber(eventCount) }) };
    }
    if (sseStatus === "error") return { color: "var(--color-destructive)", text: t("presence.offline") };
    if (sseStatus === "connecting") return { color: "var(--color-muted-foreground)", text: t("presence.connecting") };
    if (sseStatus === "reconnecting") return { color: "var(--color-warning)", text: t("presence.reconnecting") };
    return { color: "var(--color-muted-foreground)", text: t("presence.idle") };
  })();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2",
        "border-b border-[var(--color-border)] bg-background/80",
        "px-3 backdrop-blur-sm md:px-5",
      )}
    >
      <MobileNavTrigger />

      <div className="flex-1" />

      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        aria-label={t("commandPalette.open")}
        className={cn(
          "grid h-9 w-9 cursor-pointer place-items-center rounded-md md:hidden",
          "text-[var(--color-muted-foreground)] hover:bg-[var(--color-accent)] hover:text-[var(--color-foreground)]",
          "transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out-cubic)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
        )}
      >
        <Search className="h-4 w-4" aria-hidden />
      </button>

      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        title={t("commandPalette.open")}
        className={cn(
          "hidden h-8 cursor-pointer items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-muted)] px-2.5 text-xs",
          "text-[var(--color-muted-foreground)]",
          "transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out-cubic)]",
          "hover:text-[var(--color-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
          "md:inline-flex",
        )}
      >
        <Search className="h-3.5 w-3.5" />
        <span>{t("search")}</span>
        <kbd className="ml-2 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-1.5 py-px font-mono text-[10px] font-medium tracking-tight">
          ⌘K
        </kbd>
      </button>

      <NotificationBell />

      {/* `modal={false}`: the sign-out dialog opens from a menu item, and a modal menu would leave the page unclickable. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={t("profileMenu.open")}
            className={cn(
              "group flex cursor-pointer items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 outline-none",
              "transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out-cubic)]",
              "hover:bg-[var(--color-accent)]",
              "focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
              "data-[state=open]:bg-[var(--color-accent)]",
            )}
          >
            <SquareUserAvatar src={avatarUrl} name={user?.name ?? user?.email} />
            <div className="hidden min-w-0 max-w-44 text-left md:block">
              <p className="truncate text-[12px] font-medium leading-none text-[var(--color-foreground)]">{user?.name ?? user?.email ?? t("unknownUser")}</p>
              <p data-testid="role-caption" className="mt-1 truncate text-[10px] leading-none text-[var(--color-muted-foreground)]">
                {roleCaption}
              </p>
            </div>
            <ChevronsUpDown
              className={cn("size-3.5 shrink-0 text-muted-foreground/50", "transition-colors duration-[var(--duration-fast)]", "group-hover:text-[var(--color-muted-foreground)]")}
              aria-hidden
            />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" sideOffset={6} className="w-[240px] p-0">
          <div className="px-3 py-2.5">
            <p className="truncate text-[12px] font-semibold text-[var(--color-foreground)]">{user?.name ?? user?.email ?? t("unknownUser")}</p>
            {user?.email && user.name && <p className="mt-0.5 truncate text-[10.5px] text-[var(--color-muted-foreground)]">{user.email}</p>}
            <p className="mt-0.5 truncate text-[10.5px] text-[var(--color-muted-foreground)]">{roleCaption}</p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <span
                aria-hidden
                className={cn("inline-flex size-1.5 rounded-full", sseStatus === "connected" && "pulse-dot")}
                style={{ backgroundColor: presence.color, color: presence.color }}
              />
              <span className="text-[10px] text-[var(--color-muted-foreground)]">{presence.text}</span>
            </div>
          </div>

          <DropdownMenuSeparator className="!my-0" />

          <DropdownMenuLabel className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
            {t("theme.title")}
          </DropdownMenuLabel>
          <div className="px-1 pb-1">
            <ThemeMenuItem icon={Sun} label={t("theme.light")} active={mode === "light"} onSelect={() => setMode("light")} />
            <ThemeMenuItem icon={Moon} label={t("theme.dark")} active={mode === "dark"} onSelect={() => setMode("dark")} />
            <ThemeMenuItem icon={Monitor} label={t("theme.system")} active={mode === "system"} onSelect={() => setMode("system")} />
          </div>

          <DropdownMenuSeparator className="!my-0" />

          <DropdownMenuLabel className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
            {t("language")}
          </DropdownMenuLabel>
          <div className="px-1 pb-1">
            {SUPPORTED.map((tag) => (
              <LanguageMenuItem key={tag} label={t(LANGUAGE_LABEL_KEYS[tag])} active={i18n.resolvedLanguage === tag} onSelect={() => onSelectLanguage(tag)} />
            ))}
          </div>

          <DropdownMenuSeparator className="!my-0" />

          {myTenants.length === 1 && (
            <>
              <DropdownMenuLabel className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
                {t("tenantSwitch.title")}
              </DropdownMenuLabel>
              <p data-testid="current-tenant" className="flex items-center gap-2 truncate px-3.5 pb-2 text-[12px] text-[var(--color-foreground)]">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-muted-foreground)]" aria-hidden />
                <span className="truncate">{myTenants[0].name || myTenants[0].id}</span>
              </p>

              <DropdownMenuSeparator className="!my-0" />
            </>
          )}

          {myTenants.length > 1 && (
            <>
              <DropdownMenuLabel className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
                {t("tenantSwitch.title")}
              </DropdownMenuLabel>
              <div className="px-1 pb-1">
                {myTenants.map((tenant) => (
                  <ThemeMenuItem
                    key={tenant.id}
                    icon={Building2}
                    label={tenant.name || tenant.id}
                    active={tenant.id === user?.tenant}
                    onSelect={() => {
                      if (tenant.id !== user?.tenant && !switchMutation.isPending) switchMutation.mutate(tenant.id);
                    }}
                  />
                ))}
              </div>

              <DropdownMenuSeparator className="!my-0" />
            </>
          )}

          <DropdownMenuLabel className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">
            {t("account.title")}
          </DropdownMenuLabel>
          <div className="px-1 pb-1">
            <SimpleMenuItem icon={UserRound} label={t("account.profile")} onSelect={() => navigate("/settings/profile")} />
            <SimpleMenuItem icon={SettingsIcon} label={t("account.settings")} onSelect={() => navigate("/settings")} />
            <SimpleMenuItem icon={KeyRound} label={t("account.apiKeys")} onSelect={() => navigate("/settings/api-keys")} />
          </div>

          <DropdownMenuSeparator className="!my-0" />

          <div className="px-1 py-1">
            <DropdownMenuItem destructive onSelect={() => setConfirmOpen(true)} className="!my-0 cursor-pointer rounded-md !px-2.5 !py-1.5">
              <LogOut className="size-3.5" />
              <span className="text-[12.5px] font-medium">{t("account.signOut")}</span>
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("signOut.title")}</DialogTitle>
            <DialogDescription>{t("signOut.description")}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="flex items-center gap-3 rounded-md border border-[var(--color-border)] bg-[var(--color-muted)] px-3 py-2.5">
              <Avatar name={user?.name ?? user?.email ?? "?"} src={avatarUrl} size="md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium tracking-tight">{user?.name ?? user?.email ?? t("unknownUser")}</div>
                {user?.email && user.name && <div className="truncate text-xs text-[var(--color-muted-foreground)]">{user.email}</div>}
              </div>
              <span className="max-w-[40%] truncate text-xs text-[var(--color-muted-foreground)]">{roleCaption}</span>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)}>
              {t("signOut.cancel")}
            </Button>
            <Button variant="destructive" size="sm" onClick={onConfirmSignOut} autoFocus>
              <LogOut className="mr-1.5 h-3.5 w-3.5" />
              {t("signOut.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  );
}
