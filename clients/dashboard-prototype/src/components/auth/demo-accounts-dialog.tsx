import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DEMO_ACCOUNT_GROUPS, TIER_LABEL, type DemoAccount } from "@/pages/login.demo-accounts";

// The demo picker of the sign-in page: the people of the demo firm, one tap signs in as that person. The dashboard's
// version is a two-pane "live demo" in mono capitals; this one speaks like the rest of the app (sentence case, the
// body font) and shows the list of firms only when there is more than one to choose from.

interface DemoAccountsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A person was chosen: the caller signs in with their account. */
  onPick: (account: DemoAccount) => void;
}

export function DemoAccountsDialog({ open, onOpenChange, onPick }: DemoAccountsDialogProps) {
  const { t } = useTranslation("auth");
  const firms = DEMO_ACCOUNT_GROUPS;
  const [activeIdx, setActiveIdx] = useState(0);

  // Back to the first firm each time the dialog opens (set during render, not in an effect).
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setActiveIdx(0);
  }

  const active = firms[activeIdx];
  const pick = (account: DemoAccount) => {
    onOpenChange(false);
    onPick(account);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden rounded-2xl border-border/70 p-0 sm:max-w-[520px]">
        <DialogTitle className="sr-only">{t("demo.dialogTitle")}</DialogTitle>
        <DialogDescription className="sr-only">{t("demo.dialogDescription")}</DialogDescription>

        <header className="px-6 pt-6 pb-4">
          <h2 className="font-display text-[22px] font-semibold leading-[1.15] tracking-tight text-foreground">
            {t("demo.title")}
          </h2>
          <p className="mt-1.5 max-w-[44ch] text-[13px] leading-relaxed text-muted-foreground">{t("demo.subtitle")}</p>
        </header>

        {firms.length > 1 && (
          <nav aria-label={t("demo.tenantsAria")} className="flex gap-1.5 overflow-x-auto border-t border-border/60 px-6 py-3">
            {firms.map((firm, i) => (
              <button
                key={firm.tenant}
                type="button"
                aria-pressed={i === activeIdx}
                onClick={() => setActiveIdx(i)}
                className={
                  "shrink-0 cursor-pointer rounded-full border px-3 py-1 text-[12.5px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary/40 " +
                  (i === activeIdx
                    ? "border-primary/40 bg-primary/10 text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground")
                }
              >
                {firm.tenantLabel}
              </button>
            ))}
          </nav>
        )}

        <div className="border-t border-border/60">
          <p className="px-6 pt-3 text-[12px] text-muted-foreground">
            {active?.tenantLabel} · {t("demo.userCount", { count: active?.accounts.length ?? 0 })}
          </p>
          <ul className="max-h-[360px] overflow-y-auto px-3 pt-1.5 pb-3">
            {active?.accounts.map((account) => (
              <li key={account.email}>
                <PersonRow account={account} onPick={pick} />
              </li>
            ))}
          </ul>
        </div>

        <p className="border-t border-border/60 bg-background/40 px-6 py-3 text-[12px] text-muted-foreground">
          {t("demo.resets")}
        </p>
      </DialogContent>
    </Dialog>
  );
}

function PersonRow({ account, onPick }: { account: DemoAccount; onPick: (account: DemoAccount) => void }) {
  const fullName = `${account.firstName} ${account.lastName}`;
  const initials = useMemo(() => {
    const parts = fullName.split(/\s+/);
    return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
  }, [fullName]);

  return (
    <button
      type="button"
      onClick={() => onPick(account)}
      className="group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left outline-none transition-colors hover:bg-primary/[0.06] focus-visible:bg-primary/[0.06] focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[12px] font-semibold text-primary"
      >
        {initials || "?"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[14px] font-medium text-foreground">{fullName}</span>
          <span className="text-[12px] text-muted-foreground">{TIER_LABEL[account.tier]}</span>
        </span>
        <span className="block truncate text-[12.5px] text-muted-foreground">{account.email}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground/50 group-hover:text-primary" aria-hidden />
    </button>
  );
}
