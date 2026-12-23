import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { CircleCheck, CircleHelp, ScanSearch, TriangleAlert, type LucideIcon } from "lucide-react";
import { Button, Input, Label, cn } from "@trislabcompany/framework-ui";
import type { ParseKeys } from "i18next";
import { useFormat } from "@/hooks/use-format";
import { parsePrice } from "@/lib/parse-price";
import type { PriceMatch, ReadLine } from "@/mocks/review";

/** What the person decided for a line: the price that goes into the quote. */
export type Decision = PriceMatch;

type Shown = "matched" | "check" | "unmatched" | "accepted";

const STATUS: Record<Shown, { icon: LucideIcon; label: ParseKeys<"review">; tone: string }> = {
  matched: { icon: CircleCheck, label: "status.matched", tone: "text-success-text" },
  accepted: { icon: CircleCheck, label: "status.accepted", tone: "text-success-text" },
  check: { icon: ScanSearch, label: "status.check", tone: "text-foreground font-semibold" },
  unmatched: { icon: TriangleAlert, label: "status.unmatched", tone: "text-foreground font-semibold" },
};

type Props = {
  line: ReadLine;
  decision: Decision | undefined;
  selected: boolean;
  onSelect: (id: string) => void;
  onDecide: (id: string, decision: Decision) => void;
};

export function ReviewLine({ line, decision, selected, onSelect, onDecide }: Props) {
  const { t } = useTranslation("review");
  const { price: money, number } = useFormat();
  const uid = useId();

  const needsLook = decision === undefined && line.status !== "matched";
  const shown: Shown = decision ? "accepted" : line.status;
  const { icon: StatusIcon, label, tone } = STATUS[shown];

  // The candidates of the price list: the best match first, then the close ones, each once.
  const candidates = [line.match, ...line.alternatives]
    .filter((candidate): candidate is PriceMatch => candidate !== null)
    .filter((candidate, index, all) => all.findIndex((other) => other.item === candidate.item) === index);

  const [open, setOpen] = useState(needsLook);
  const [choice, setChoice] = useState(candidates[0]?.item ?? "");
  const [manual, setManual] = useState("");

  const price = decision?.unitPrice ?? (line.status === "matched" ? line.match?.unitPrice : undefined);
  const matchShown = decision ?? line.match;
  const manualPrice = parsePrice(manual);
  const manualTyped = manual.trim() !== "";
  const canUseManual = manualTyped && Number.isFinite(manualPrice) && manualPrice > 0;
  const canChange = !open && (line.status !== "unmatched" || decision !== undefined);

  // Closing the panel removes the button that had focus, so focus goes on deliberately: to the next line that needs a
  // look, or, when none is left, back to this line's own "Change". The panel's first control takes it when it opens.
  const focusAfter = (find: () => HTMLElement | null | undefined) => requestAnimationFrame(() => find()?.focus());
  const lineElement = () => document.getElementById(`line-${line.id}`);

  const afterDecision = () =>
    focusAfter(() => document.querySelector<HTMLElement>("[data-needs-look] button") ?? lineElement()?.querySelector<HTMLElement>("[data-change]"));

  const accept = () => {
    const picked = candidates.find((candidate) => candidate.item === choice);
    if (picked) onDecide(line.id, picked);
    setOpen(false);
    afterDecision();
  };
  const useManual = () => {
    onDecide(line.id, { item: line.description, unitPrice: manualPrice });
    setOpen(false);
    afterDecision();
  };
  const openPanel = () => {
    setOpen(true);
    focusAfter(() => lineElement()?.querySelector<HTMLElement>("fieldset input, input[inputmode]"));
  };

  return (
    <li
      id={`line-${line.id}`}
      data-needs-look={needsLook || undefined}
      className={cn("scroll-mt-24 border-b border-border px-3 py-3", needsLook && "mark-stroke", selected && !needsLook && "bg-surface-4")}
    >
      <div className="flex items-start gap-3">
        <span className="w-9 shrink-0 pt-0.5 font-display text-lg font-semibold tabular-nums text-muted-foreground">{line.number}</span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <button
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(line.id)}
            className="block min-h-11 w-full rounded-sm py-1 text-left text-base leading-snug hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {line.description}
          </button>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className={cn("flex items-center gap-1.5 text-base", tone)}>
              <StatusIcon className="size-5 shrink-0" aria-hidden="true" />
              {t(label)}
            </p>
            {matchShown && !open && (
              <p className="min-w-0 text-sm text-muted-foreground">
                {matchShown.item}
                {!decision && line.match && <> · {t("match.confidence", { percent: Math.round(line.match.confidence * 100) })}</>}
              </p>
            )}
            {canChange && (
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto min-h-11 min-w-11"
                data-change
                aria-label={t("action.change.line", { number: line.number })}
                onClick={openPanel}
              >
                {t("action.change")}
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <p className="text-base text-muted-foreground tabular-nums">
              {number(line.quantity)} {line.unit}
              {price !== undefined && <> × {money(price)}</>}
            </p>
            {price !== undefined && <p className="font-display text-xl font-semibold tabular-nums">{money(line.quantity * price)}</p>}
          </div>

          {open && (
            <div className="space-y-3 rounded-md border border-border-strong bg-card p-3">
              {candidates.length > 0 ? (
                <fieldset className="space-y-1">
                  <legend className="mb-1 text-sm font-medium text-muted-foreground">{t("match.alternatives")}</legend>
                  {candidates.map((candidate) => (
                    <label
                      key={candidate.item}
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-2 text-base hover:bg-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring"
                    >
                      <input
                        type="radio"
                        name={`${uid}-candidate`}
                        checked={choice === candidate.item}
                        onChange={() => setChoice(candidate.item)}
                        className="size-5 accent-primary"
                      />
                      <span className="flex-1">{candidate.item}</span>
                      <span className="tabular-nums text-muted-foreground">{money(candidate.unitPrice)}</span>
                    </label>
                  ))}
                  <div className="pt-1">
                    <Button size="lg" className="min-h-11" aria-label={t("action.accept.line", { number: line.number })} onClick={accept}>
                      {t("action.accept")}
                    </Button>
                  </div>
                </fieldset>
              ) : (
                <p className="flex items-center gap-2 text-base">
                  <CircleHelp className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {t("match.none")}
                </p>
              )}

              <div className="space-y-1">
                <Label htmlFor={`${uid}-price`}>{t("price.label")}</Label>
                <div className="flex flex-wrap items-center gap-3">
                  <Input
                    id={`${uid}-price`}
                    inputMode="decimal"
                    value={manual}
                    onChange={(event) => setManual(event.target.value)}
                    aria-invalid={manualTyped && !canUseManual}
                    aria-describedby={manualTyped && !canUseManual ? `${uid}-price-hint` : undefined}
                    className="h-11 w-32 text-base tabular-nums"
                  />
                  <Button
                    variant="outline"
                    size="lg"
                    className="min-h-11"
                    disabled={!canUseManual}
                    aria-label={t("price.use.line", { number: line.number })}
                    onClick={useManual}
                  >
                    {t("price.use")}
                  </Button>
                </div>
                {manualTyped && !canUseManual && (
                  <p id={`${uid}-price-hint`} className="text-sm font-medium text-destructive">
                    {t("price.invalid")}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
