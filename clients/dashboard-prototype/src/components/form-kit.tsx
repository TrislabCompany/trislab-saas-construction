import { useId, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Input, cn } from "@trislabcompany/framework-ui";
import { NativeSelect, Textarea } from "@/components/controls";
import { Sign } from "@/components/sign";

// The parts of every form of Construction. A form is a page of its own (a route such as /crm/customers/new), not a
// dialog: on a phone it has the whole screen, the Back link and the Save bar stay where the thumb is, and the address
// can be shared. The page, its sections and its chips are framework-ui-prototype's; the fields stay here, because a
// mistake in one is marked with Construction's stop sign.

// `Crumbs` takes the steps of components/site-trail.tsx, which builds the trail of a site.
// eslint-disable-next-line react-refresh/only-export-components -- the hook `useTried` belongs with the parts of a form
export { BackLink, Chip, ChipPicker, Crumbs, Fact, FormPage, FormSection, useTried, type Crumb } from "@trislabcompany/framework-ui-prototype";

type Common = { label: string; hint?: string; required?: boolean; error?: string | false };

/** What is wrong with a field: the stop sign and the words, never the red alone. */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="field-error">
      <Sign kind="stop" className="mt-0.5" />
      {children}
    </p>
  );
}

/**
 * The label above, the help under it (read before the field is filled, and never covered by the phone's keyboard), the
 * field and its mistake. An optional field says so in words: a star means nothing to many people.
 */
function Wrapped({ label, hint, required, error, children, id }: Common & { children: ReactNode; id: string }) {
  const { t } = useTranslation("common");
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-base font-semibold">
        {label}
        {!required && <span className="font-normal text-muted-foreground"> ({t("form.optional")})</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {children}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

const describedBy = (id: string, hint?: string, error?: string | false) => [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

export function TextField({ label, hint, required, error, value, onChange, type = "text", inputMode, autoFocus }: Common & { value: string; onChange: (value: string) => void; type?: string; inputMode?: "numeric" | "decimal" | "tel" | "email"; autoFocus?: boolean }) {
  const id = useId();
  // A date that comes filled in is not a question the person may skip, so it is not called optional.
  const [given] = useState(() => (type === "date" || type === "time") && value !== "");
  return (
    <Wrapped id={id} label={label} hint={hint} required={required || given} error={error}>
      <Input id={id} type={type} inputMode={inputMode} value={value} autoFocus={autoFocus} aria-required={required} aria-invalid={Boolean(error)} aria-describedby={describedBy(id, hint, error)} onChange={(e) => onChange(e.target.value)} className={cn(type === "date" && "sm:max-w-60")} />
    </Wrapped>
  );
}

export function TextAreaField({ label, hint, required, error, value, onChange }: Common & { value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <Wrapped id={id} label={label} hint={hint} required={required} error={error}>
      <Textarea id={id} value={value} aria-required={required} aria-invalid={Boolean(error)} aria-describedby={describedBy(id, hint, error)} onChange={(e) => onChange(e.target.value)} />
    </Wrapped>
  );
}

export function SelectField({ label, hint, required, error, value, onChange, options, placeholder }: Common & { value: string; onChange: (value: string) => void; options: { id: string; label: string }[]; placeholder?: string }) {
  const id = useId();
  return (
    // A select without an empty choice always has an answer: to call it optional would be noise.
    <Wrapped id={id} label={label} hint={hint} required={required || (placeholder === undefined && !options.some((o) => o.id === ""))} error={error}>
      <NativeSelect id={id} value={value} aria-required={required} aria-invalid={Boolean(error)} aria-describedby={describedBy(id, hint, error)} onChange={(e) => onChange(e.target.value)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </NativeSelect>
    </Wrapped>
  );
}
