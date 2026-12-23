import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, UserSearch } from "lucide-react";
import { Badge, Button, Input } from "@trislabcompany/framework-ui";
import { EMPTY_QUERY, searchEngineers, type Engineer } from "@/mocks/engineers";

// A search in the register of authorised engineers, for a field of the site diary or of a site (the designer, the person in
// charge of the works, the supervisor). It opens under the field, finds by name, number, company or place, and writes the
// engineer's details into the field when one is chosen. It is a block of the page, not a dialog.
export function EngineerSearch({ label, onPick }: { label: string; onPick: (engineer: Engineer) => void }) {
  const { t } = useTranslation("procurement");
  const id = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const found = searchEngineers({ ...EMPTY_QUERY, text }).slice(0, 5);

  return (
    <div className="space-y-2">
      <Button type="button" variant="ghost" className="min-h-[var(--control-h)] px-2 text-primary-text" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <UserSearch aria-hidden="true" />
        {t("engineers.find", { field: label })}
      </Button>
      {open && (
        <div id={id} className="space-y-2 rounded-md border border-border bg-surface-4/40 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="search" value={text} onChange={(e) => setText(e.target.value)} aria-label={t("engineers.search.label")} placeholder={t("engineers.search.placeholder")} className="h-[var(--control-h)] pl-10 text-base" autoFocus />
          </div>
          {found.length === 0 ? (
            <p className="text-base text-muted-foreground">{t("engineers.none")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {found.map((x) => (
                <li key={x.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(x);
                      setOpen(false);
                      setText("");
                    }}
                    className="flex min-h-[var(--control-h)] w-full items-center gap-3 px-2 py-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-medium">{x.name}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {x.company}, {x.city}
                      </span>
                    </span>
                    <Badge variant="outline">{x.number}</Badge>
                    <span className="hidden text-sm text-muted-foreground sm:inline">{t(`engineers.title.${x.title}`)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
