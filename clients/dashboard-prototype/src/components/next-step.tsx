import { useTranslation } from "react-i18next";
import { CalendarCheck, CircleCheck, FilePlus2, Hourglass, PencilLine, Receipt, ScanSearch, Send, type LucideIcon } from "lucide-react";
import { cn } from "@trislabcompany/framework-ui";
import { linesToCheck, nextStepOf, type Project } from "@/mocks/store";

// What the firm does next on a project, in one sentence. A project that waits on a look at the read lines gets the
// highlighter: it is the one thing in the list that asks the person to act now.
export function NextStep({ project, className }: { project: Project; className?: string }) {
  const { t } = useTranslation("projects");
  const client = project.client;
  const next = nextStepOf(project);

  let Icon: LucideIcon;
  let text: string;
  switch (next) {
    case "files":
      Icon = FilePlus2;
      text = t("next.files");
      break;
    case "review":
      Icon = ScanSearch;
      text = t("next.review", { count: linesToCheck(project) });
      break;
    case "send":
      Icon = Send;
      text = t("next.send", { client });
      break;
    case "waiting":
      Icon = Hourglass;
      text = t("next.waiting", { client });
      break;
    case "revise":
      Icon = PencilLine;
      text = t("next.revise", { client });
      break;
    case "start":
      Icon = CalendarCheck;
      text = t("next.start");
      break;
    case "invoice":
      Icon = Receipt;
      text = t("next.invoice");
      break;
    case "done":
      Icon = CircleCheck;
      text = t("next.done");
      break;
  }

  const asks = next === "review" && linesToCheck(project) > 0;
  return (
    <span
      className={cn(
        "inline-flex items-start gap-2 rounded-sm py-0.5 pr-2 text-base",
        asks ? "mark-stroke pl-3 font-medium text-foreground" : "text-muted-foreground",
        className,
      )}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      {text}
    </span>
  );
}
