import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { Button, Input, cn } from "@trislabcompany/framework-ui";
import { Field } from "@/components/list";
import { NativeSelect, Textarea } from "@/components/controls";

// The parts of every form of Construction. A form is a page of its own (a route such as /crm/customers/new), not a
// dialog: on a phone it has the whole screen, the Back link and the Save bar stay where the thumb is, and the address
// can be shared. Written phone first: one column, 44 px controls, 16 px text; the page widens to a readable column.

/** The page of a form: the way back, the title, the fields, and a bar with Cancel and Save at the foot. */
export function FormPage({
  title,
  description,
  backTo,
  backLabel,
  submitLabel,
  onSubmit,
  children,
  extra,
}: {
  title: string;
  description?: string;
  backTo: string;
  backLabel: string;
  submitLabel: string;
  /** Returns false when a field is missing: the form stays and shows what is needed. */
  onSubmit: () => boolean | void;
  children: ReactNode;
  /** Buttons beside Save, for example Delete. */
  extra?: ReactNode;
}) {
  const { t } = useTranslation("common");
  // A number field hands over its value when it loses focus or on Enter; the submit waits one tick so it sees that value.
  const latest = useRef(onSubmit);
  useEffect(() => {
    latest.current = onSubmit;
  });
  return (
    <form
      noValidate
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        setTimeout(() => latest.current(), 0);
      }}
      className="mx-auto w-full max-w-2xl space-y-6 pb-24 sm:pb-6"
    >
      <div className="space-y-2">
        <Link
          to={backTo}
          className="inline-flex min-h-[var(--control-h)] items-center gap-2 text-base font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
          {backLabel}
        </Link>
        <h1 className="font-display text-3xl font-semibold leading-tight">{title}</h1>
        {description && <p className="text-base text-muted-foreground">{description}</p>}
      </div>
      <div className="space-y-5">{children}</div>
      <div className="fixed inset-x-0 bottom-0 z-10 flex gap-3 border-t border-border bg-background p-4 sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <Button asChild variant="outline" className="min-h-[var(--control-h)] flex-1 sm:flex-none">
          <Link to={backTo}>{t("action.cancel")}</Link>
        </Button>
        {extra}
        <Button type="submit" className="min-h-[var(--control-h)] flex-[2] sm:flex-none">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** The fields of one block of a form, under a heading. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-md border border-border p-4">
      <legend className="px-1 font-display text-lg font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

/** The state of a form that checks what is missing only after the person tried to save. */
// eslint-disable-next-line react-refresh/only-export-components -- a hook that belongs with the parts of a form
export function useTried() {
  const [tried, setTried] = useState(false);
  return { tried, attempt: () => setTried(true) };
}

type Common = { label: string; hint?: string; required?: boolean; error?: string | false };

function Wrapped({ label, hint, required, error, children, id }: Common & { children: ReactNode; id: string }) {
  return (
    <Field id={id} label={label} hint={hint} required={required}>
      {children}
      {error && <p className="text-sm font-medium text-destructive">{error}</p>}
    </Field>
  );
}

export function TextField({ label, hint, required, error, value, onChange, type = "text", inputMode, autoFocus }: Common & { value: string; onChange: (value: string) => void; type?: string; inputMode?: "numeric" | "decimal" | "tel" | "email"; autoFocus?: boolean }) {
  const id = useId();
  return (
    <Wrapped id={id} label={label} hint={hint} required={required} error={error}>
      <Input id={id} type={type} inputMode={inputMode} value={value} autoFocus={autoFocus} aria-invalid={Boolean(error)} onChange={(e) => onChange(e.target.value)} className="h-[var(--control-h)] text-base" />
    </Wrapped>
  );
}

export function TextAreaField({ label, hint, required, error, value, onChange }: Common & { value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <Wrapped id={id} label={label} hint={hint} required={required} error={error}>
      <Textarea id={id} value={value} aria-invalid={Boolean(error)} onChange={(e) => onChange(e.target.value)} />
    </Wrapped>
  );
}

export function SelectField({ label, hint, required, error, value, onChange, options, placeholder }: Common & { value: string; onChange: (value: string) => void; options: { id: string; label: string }[]; placeholder?: string }) {
  const id = useId();
  return (
    <Wrapped id={id} label={label} hint={hint} required={required} error={error}>
      <NativeSelect id={id} value={value} aria-invalid={Boolean(error)} onChange={(e) => onChange(e.target.value)}>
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

/** Choose several of a short list (the workers of a day, the tools of a step): big toggles, not a drop-down. */
export function ChipPicker({ label, hint, options, value, onChange, empty }: { label: string; hint?: string; options: { id: string; label: string }[]; value: string[]; onChange: (value: string[]) => void; empty?: string }) {
  const id = useId();
  const toggle = (optionId: string) => onChange(value.includes(optionId) ? value.filter((v) => v !== optionId) : [...value, optionId]);
  return (
    <div role="group" aria-labelledby={id} className="space-y-1.5">
      <p id={id} className="text-sm font-medium">
        {label}
      </p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      {options.length === 0 && empty ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={value.includes(o.id)}
              onClick={() => toggle(o.id)}
              className={cn(
                "min-h-[var(--control-h)] rounded-md border px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                value.includes(o.id) ? "border-primary bg-primary text-primary-foreground" : "border-border-strong bg-card text-foreground hover:bg-accent",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A small figure with its name, as a block of an overview. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-base font-medium">{children}</dd>
    </div>
  );
}
