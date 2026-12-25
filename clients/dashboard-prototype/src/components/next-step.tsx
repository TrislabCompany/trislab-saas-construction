import { useTranslation } from "react-i18next";
import { cn } from "@trislabcompany/framework-ui";
import { Sign, type SignKind } from "@/components/sign";
import { linesToCheck, nextStepOf, type Project } from "@/mocks/store";

// What the firm does next on a project, in one sentence behind a sign: the yellow triangle where the read lines wait for
// a look, the blue circle where it is the firm's turn, the open ring while the customer decides, the green square at the end.
const SIGN: Record<ReturnType<typeof nextStepOf>, SignKind> = { files: "do", review: "watch", send: "do", waiting: "none", revise: "do", start: "do", invoice: "do", done: "safe" };

export function NextStep({ project, className }: { project: Project; className?: string }) {
  const { t } = useTranslation("projects");
  const next = nextStepOf(project);
  return (
    <span className={cn("inline-flex items-start gap-2 text-base", className)}>
      <Sign kind={SIGN[next]} className="mt-0.5" />
      {next === "review" ? t("next.review", { count: linesToCheck(project) }) : t(`next.${next}`, { client: project.client })}
    </span>
  );
}
