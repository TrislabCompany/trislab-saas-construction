import { useId, type ReactNode } from "react";
import { cn } from "@trislabcompany/framework-ui";

/** One of a few, each on a row of its own with room for a thumb: real radio buttons, so arrow keys and screen readers know them. */
export function ChoiceList({ label, value, onChange, options, row = false }: { label: string; value: string; onChange: (value: string) => void; options: { id: string; label: ReactNode; sample?: ReactNode }[]; row?: boolean }) {
  const name = useId();
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1.5 text-base font-semibold">{label}</legend>
      <div className={cn("grid gap-2", row && "sm:grid-cols-3")}>
        {options.map((option) => (
          <label
            key={option.id}
            className="flex min-h-[var(--control-h)] cursor-pointer items-center gap-3 rounded-[var(--radius)] border border-input px-4 py-2 text-base has-[:checked]:border-foreground has-[:checked]:bg-accent has-[:checked]:font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring"
          >
            <input type="radio" name={name} value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} className="size-5 shrink-0 accent-foreground" />
            <span className="min-w-0 flex-1">
              {option.label}
              {option.sample && <span className="mt-0.5 block text-sm font-normal text-muted-foreground">{option.sample}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
