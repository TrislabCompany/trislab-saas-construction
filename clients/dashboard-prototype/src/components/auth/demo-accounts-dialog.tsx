import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { Input } from "@trislabcompany/framework-ui";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Pager } from "@/components/pager";
import { usePaged } from "@/lib/use-paged";
import { DEMO_ACCOUNT_GROUPS, TIER_LABEL, type DemoAccount } from "@/pages/login.demo-accounts";

// The demo picker of the sign-in page: the people of the demo firm, one tap signs in as that person. The rows are those
// of every other list, with the same pager.

interface DemoAccountsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A person was chosen: the caller signs in with their account. */
  onPick: (account: DemoAccount) => void;
}

export function DemoAccountsDialog({ open, onOpenChange, onPick }: DemoAccountsDialogProps) {
  const { t } = useTranslation("auth");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("demo.title")}</DialogTitle>
          <DialogDescription>{t("demo.subtitle")}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {DEMO_ACCOUNT_GROUPS.map((firm) => (
            <Firm
              key={firm.tenant}
              name={firm.tenantLabel}
              accounts={firm.accounts}
              onPick={(account) => {
                onOpenChange(false);
                onPick(account);
              }}
            />
          ))}
          <p className="text-sm text-muted-foreground">{t("demo.resets")}</p>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function Firm({ name, accounts, onPick }: { name: string; accounts: readonly DemoAccount[]; onPick: (account: DemoAccount) => void }) {
  const { t } = useTranslation("auth");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const found = accounts.filter((a) => `${a.firstName} ${a.lastName} ${TIER_LABEL[a.tier]}`.toLowerCase().includes(needle));
  const { rows, pager } = usePaged(found, needle);
  return (
    <section aria-label={name} className="space-y-3">
      <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t("demo.search")} placeholder={t("demo.search")} />
      <ul className="divide-y divide-border border-y border-border">
        {rows.map((account) => (
          <li key={account.email}>
            <button type="button" onClick={() => onPick(account)} className="flex min-h-[var(--control-h)] w-full items-center gap-3 py-2 text-left hover:bg-accent focus-visible:-outline-offset-2">
              <span className="min-w-0 flex-1">
                <span className="block text-[length:var(--type-row)] font-bold leading-snug">{`${account.firstName} ${account.lastName}`}</span>
                <span className="block text-sm text-muted-foreground">{TIER_LABEL[account.tier]}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <Pager {...pager} />
    </section>
  );
}
