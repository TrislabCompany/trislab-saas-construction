import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Input, cn } from "@trislabcompany/framework-ui";
import { parsePrice } from "@/lib/parse-price";

// A number a person types, in either language's habit ("38,50" or "38.50"). It keeps what was typed until the field is
// left or Enter is pressed, then hands over the number, or says why it cannot.
export function NumberInput({
  value,
  onCommit,
  label,
  min = 0,
  className,
  disabled,
  blankZero = false,
}: {
  value: number;
  onCommit: (value: number) => void;
  label: string;
  min?: number;
  className?: string;
  disabled?: boolean;
  /** Zero shows as an empty field, and an empty field is zero: for a grid where most cells stay empty. */
  blankZero?: boolean;
}) {
  const { t, i18n } = useTranslation("common");
  const uid = useId();
  const shown =
    blankZero && value === 0 ? "" : new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2, useGrouping: false }).format(value);
  const [text, setText] = useState<string | null>(null);
  const typed = text ?? shown;
  const parsed = blankZero && typed.trim() === "" ? 0 : parsePrice(typed);
  const invalid = text !== null && (!Number.isFinite(parsed) || parsed < min);

  const commit = () => {
    if (text === null) return;
    if (Number.isFinite(parsed) && parsed >= min) {
      onCommit(parsed);
      setText(null);
    }
  };

  return (
    <>
      <Input
        inputMode="decimal"
        aria-label={label}
        value={typed}
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${uid}-hint` : undefined}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") setText(null);
        }}
        className={cn("h-[var(--control-h)] text-right text-base tabular-nums", className)}
      />
      {invalid && (
        <p id={`${uid}-hint`} className="text-sm font-medium text-destructive">
          {t("number.invalid")}
        </p>
      )}
    </>
  );
}
