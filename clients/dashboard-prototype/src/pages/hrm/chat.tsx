import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { MessageSquare } from "lucide-react";
import { ChatTabs } from "@/components/chat-tabs";
import { EntityPageHeader } from "@/components/list";
import { ensureSiteChats } from "@/mocks/chat";
import { useConstruction } from "@/mocks/construction";

// The conversations of the firm, each in a tab of its own. The first tabs are the defaults (the crew; the owners and the
// investor of each site), "+" opens a new tab and puts into it whom the person likes. A person sees the tabs of the groups
// they are in and the ones they were added to, and no other.
export function ChatPage() {
  const { t } = useTranslation("chat");
  const { sites } = useConstruction();
  useEffect(() => {
    for (const s of sites.filter((x) => x.status !== "closed")) ensureSiteChats({ scope: s.projectId ?? s.id, name: s.name, customer: s.customer ? { id: s.customer.id, name: s.customer.name } : null });
  }, [sites]);
  return (
    <div className="space-y-6">
      <EntityPageHeader icon={MessageSquare} title={t("title")} description={t("description")} />
      <ChatTabs all />
    </div>
  );
}
