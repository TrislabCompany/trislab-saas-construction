import { useEffect, useRef, useState, type ComponentType } from "react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Building2, Check, KeyRound, LogOut, Plus, Search, Settings as SettingsIcon, Sun, UserRound } from "lucide-react";
import { useCommandPalette } from "@/components/command-palette/command-palette-context";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { QuickAdd, useQuickActions } from "@/components/layout/quick-add";
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { API_KEYS_GATE } from "@/components/layout/nav-data";
import { getMyProfileWithETag, updateMyProfile, type MeDto } from "@/api/identity";
import { isGranted } from "@/auth/route-gate";
import { getMyTenants } from "@/auth/api";
import { apiFetch } from "@/lib/api-client";
import i18n, { changeLanguage, LANGUAGES } from "@/i18n";
import { useAuth } from "@/auth/use-auth";
import { isHighContrast, setReading, useReading } from "@/lib/reading";
import { cn } from "@/lib/cn";

// The top bar: the firm on a phone (the menu shows it on a wide screen), Add on a wide screen
// (the bottom bar has it on a phone), search, the bell and the person. The menu of the person holds what is theirs: the
// language, sunlight, their settings and the way out. The light and dark scheme is in Settings, Appearance.

function initialsOf(name?: string | null): string {
  const parts = (name ?? "").split(/\s+/).filter((w) => w.length > 0 && !w.endsWith("."));
  return parts.map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
}

function UserPicture({ src, name }: { src?: string | null; name?: string | null }) {
  // Keyed by the src that failed, so a new src resets it without an effect.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-sm font-bold text-secondary-foreground">
      {src && failedSrc !== src ? <img src={src} alt="" onError={() => setFailedSrc(src)} className="size-full object-cover" /> : initialsOf(name)}
    </span>
  );
}

const ITEM = "flex min-h-[var(--control-h)] cursor-pointer items-center gap-3 rounded-[var(--radius)] px-3 text-base";

function MenuRow({ icon: Icon, label, checked, lang, keepOpen, onSelect }: { icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>; label: string; checked?: boolean; lang?: string; keepOpen?: boolean; onSelect: () => void }) {
  return (
    <DropdownMenuItem
      role={checked === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={checked}
      lang={lang}
      onSelect={(event) => {
        if (keepOpen) event.preventDefault();
        onSelect();
      }}
      className={ITEM}
    >
      {Icon && <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden={true} />}
      <span className={cn("min-w-0 flex-1", checked && "font-bold")}>{label}</span>
      {checked && <Check className="size-5 shrink-0 text-primary-text" aria-hidden="true" />}
    </DropdownMenuItem>
  );
}

const ICON_BUTTON = "grid size-11 shrink-0 place-items-center rounded-[var(--radius)] text-foreground hover:bg-accent";

export function Topbar() {
  const { user, logout, impersonation, switchTenant } = useAuth();
  const { t } = useTranslation();
  const { data: profile } = useQuery({ queryKey: ["identity", "me"], queryFn: getMyProfileWithETag, staleTime: 5 * 60 * 1000 });
  const avatarUrl = profile?.profile.imageUrl ?? null;
  const queryClient = useQueryClient();
  const reading = useReading();
  const sunlight = isHighContrast(reading);
  const [adding, setAdding] = useState(false);
  const canAdd = useQuickActions().length > 0;

  // The person's roles, as the server names them: given to them or by their groups. The key holds the person, so the
  // caption is never one person's under another's name. A changed role shows at the next refetch.
  const rolesQuery = useQuery({
    queryKey: ["identity", "my-roles", user?.id],
    queryFn: async () => (await apiFetch<MeDto>("/api/v1/identity/me")).roles ?? [],
    enabled: !!user,
    staleTime: 60_000,
  });
  const roleCaption = (rolesQuery.data ?? []).join(", ") || t("profile.noRole");
  const name = user?.name ?? user?.email ?? t("unknownUser");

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

  const { setOpen: setPaletteOpen } = useCommandPalette();
  const navigate = useNavigate();

  const tenantsQuery = useQuery({ queryKey: ["identity", "my-tenants", user?.id], queryFn: getMyTenants, enabled: !!user && !impersonation, staleTime: 5 * 60_000 });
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

  return (
    <header data-app-chrome className="shrink-0 border-b border-border bg-background pt-[env(safe-area-inset-top)] lg:border-0">
      <div className="flex h-14 items-center gap-1 px-4 sm:px-6 lg:h-16 lg:gap-2 lg:px-10">
        <div className="min-w-0 flex-1 lg:hidden">
          <SidebarBrand collapsed={false} />
        </div>
        <div className="hidden flex-1 lg:block" />

        <button type="button" onClick={() => setPaletteOpen(true)} aria-label={t("commandPalette.open")} title={t("commandPalette.open")} className={ICON_BUTTON}>
          <Search className="size-5" aria-hidden="true" />
        </button>
        <NotificationBell />

        {/* `modal={false}`: the sign-out dialog opens from a menu item, and a modal menu would leave the page unclickable. */}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button type="button" className="flex min-h-11 items-center gap-2.5 rounded-[var(--radius)] px-1 text-left hover:bg-accent lg:pr-3">
              <span className="sr-only">{t("profileMenu.open")}</span>
              <UserPicture src={avatarUrl} name={name} />
              <span className="hidden min-w-0 max-w-48 lg:block">
                <span className="block truncate text-sm font-bold leading-tight">{name}</span>
                <span data-testid="role-caption" className="block truncate text-xs leading-tight text-muted-foreground">
                  {roleCaption}
                </span>
              </span>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" sideOffset={6} className="max-h-[calc(100dvh-5rem)] w-72 overflow-y-auto p-1.5">
            <div className="px-3 py-2">
              <p className="truncate text-base font-bold">{name}</p>
              {user?.email && user.email !== name && <p className="truncate text-sm">{user.email}</p>}
              <p className="truncate text-sm text-muted-foreground">{roleCaption}</p>
            </div>
            <DropdownMenuSeparator />

            <MenuRow icon={UserRound} label={t("account.profile")} onSelect={() => navigate("/settings/profile")} />
            <MenuRow icon={SettingsIcon} label={t("account.settings")} onSelect={() => navigate("/settings")} />
            {isGranted(API_KEYS_GATE, user?.permissions ?? []) && <MenuRow icon={KeyRound} label={t("account.apiKeys")} onSelect={() => navigate("/settings/api-keys")} />}
            <MenuRow icon={Sun} label={t("reading.sunlight")} checked={sunlight} keepOpen onSelect={() => setReading({ contrast: sunlight ? "normal" : "high" })} />
            <DropdownMenuSeparator />

            {/* Each language in its own words: a person finds theirs even when the app is in one they can't read. */}
            <DropdownMenuLabel className="px-3 pb-1 pt-2 text-sm font-semibold text-muted-foreground">{t("language")}</DropdownMenuLabel>
            {LANGUAGES.map(({ tag, name: own }) => (
              <MenuRow key={tag} lang={tag} label={own} checked={i18n.resolvedLanguage === tag} keepOpen onSelect={() => onSelectLanguage(tag)} />
            ))}
            <DropdownMenuSeparator />

            {/* An account in one firm sees only its name: there is nothing to switch to. */}
            {myTenants.length === 1 && (
              <>
                <DropdownMenuLabel className="px-3 pb-1 pt-2 text-sm font-semibold text-muted-foreground">{t("tenantSwitch.title")}</DropdownMenuLabel>
                <p data-testid="current-tenant" className="flex items-center gap-3 px-3 pb-2 text-base">
                  <Building2 className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0 truncate">{myTenants[0]!.name || myTenants[0]!.id}</span>
                </p>
                <DropdownMenuSeparator />
              </>
            )}

            {myTenants.length > 1 && (
              <>
                <DropdownMenuLabel className="px-3 pb-1 pt-2 text-sm font-semibold text-muted-foreground">{t("tenantSwitch.title")}</DropdownMenuLabel>
                {myTenants.map((tenant) => (
                  <MenuRow
                    key={tenant.id}
                    icon={Building2}
                    label={tenant.name || tenant.id}
                    checked={tenant.id === user?.tenant}
                    onSelect={() => {
                      if (tenant.id !== user?.tenant && !switchMutation.isPending) switchMutation.mutate(tenant.id);
                    }}
                  />
                ))}
                <DropdownMenuSeparator />
              </>
            )}

            <MenuRow icon={LogOut} label={t("account.signOut")} onSelect={() => setConfirmOpen(true)} />
          </DropdownMenuContent>
        </DropdownMenu>

        {canAdd && (
          <Button className="ml-2 hidden lg:inline-flex" aria-haspopup="dialog" onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" />
            {t("add.button")}
          </Button>
        )}
      </div>

      <QuickAdd open={adding} onOpenChange={setAdding} />

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("signOut.title")}</DialogTitle>
            <DialogDescription>{t("signOut.description")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              {t("signOut.cancel")}
            </Button>
            <Button
              variant="destructive"
              autoFocus
              onClick={() => {
                setConfirmOpen(false);
                logout();
              }}
            >
              {t("signOut.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  );
}
