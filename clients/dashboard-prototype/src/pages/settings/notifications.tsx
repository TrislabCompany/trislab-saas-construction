import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellRing } from "lucide-react";
import type { ParseKeys } from "i18next";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SettingsSection } from "@/pages/settings/settings-layout";
import { apiFetch } from "@/lib/api-client";
import type { NotificationChannelChoice, NotificationEvent } from "@/prototype/mock-data";

// Which events reach the person, and how. Not in the dashboard yet (its page is a placeholder until the preferences exist
// in the API); the shape here is what this product needs: an event for each thing it does on the person's behalf, a
// switch for each way of telling them.
type Preferences = Record<NotificationEvent, NotificationChannelChoice>;
const EVENTS: { id: NotificationEvent; title: ParseKeys<"prefs">; hint: ParseKeys<"prefs"> }[] = [
  { id: "reviewReady", title: "event.reviewReady.title", hint: "event.reviewReady.hint" },
  { id: "quoteAnswered", title: "event.quoteAnswered.title", hint: "event.quoteAnswered.hint" },
  { id: "priceListChanged", title: "event.priceListChanged.title", hint: "event.priceListChanged.hint" },
  { id: "hoursReminder", title: "event.hoursReminder.title", hint: "event.hoursReminder.hint" },
];

export function NotificationsSettings() {
  const { t } = useTranslation("prefs");
  const { t: ts } = useTranslation("settings");
  const queryClient = useQueryClient();

  const preferences = useQuery({
    queryKey: ["notifications", "preferences"],
    queryFn: () => apiFetch<Preferences>("/api/v1/notifications/preferences"),
  });
  const save = useMutation({
    mutationFn: (next: Preferences) => apiFetch<Preferences>("/api/v1/notifications/preferences", { method: "PUT", body: JSON.stringify(next) }),
    onSuccess: (saved) => {
      queryClient.setQueryData(["notifications", "preferences"], saved);
      toast.success(t("saved"));
    },
  });
  const test = useMutation({
    mutationFn: () => apiFetch<void>("/api/v1/notifications/test", { method: "POST" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success(t("test.sent"));
    },
  });

  const data = preferences.data;
  const toggle = (event: NotificationEvent, channel: keyof NotificationChannelChoice, on: boolean) => {
    if (!data) return;
    save.mutate({ ...data, [event]: { ...data[event], [channel]: on } });
  };

  return (
    <div className="space-y-5 tl-enter">
      <SettingsSection title={ts("notifications.title")} icon={Bell} description={t("description")}>
        <div className="divide-y divide-border">
          <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-6 pb-2 text-sm font-medium text-muted-foreground" aria-hidden="true">
            <span />
            <span className="w-16 text-center">{t("channel.app")}</span>
            <span className="w-16 text-center">{t("channel.email")}</span>
          </div>
          {EVENTS.map(({ id, title, hint }) => (
            <div key={id} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-6 py-3">
              <div className="min-w-0">
                <p className="text-base font-medium">
                  {t(title)}
                </p>
                <p className="text-sm text-muted-foreground">{t(hint)}</p>
              </div>
              {(["app", "email"] as const).map((channel) => (
                <div key={channel} className="flex w-16 justify-center">
                  <Switch
                    checked={data?.[id][channel] ?? false}
                    disabled={!data || save.isPending}
                    onCheckedChange={(on) => toggle(id, channel, on)}
                    aria-label={`${t(title)}: ${t(`channel.${channel}`)}`}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection title={t("test.title")} icon={BellRing} description={t("test.description")}>
        <Button variant="outline" className="min-h-11" disabled={test.isPending} onClick={() => test.mutate()}>
          <BellRing className="mr-1.5 size-4" aria-hidden="true" />
          {t("test.button")}
        </Button>
      </SettingsSection>
    </div>
  );
}
