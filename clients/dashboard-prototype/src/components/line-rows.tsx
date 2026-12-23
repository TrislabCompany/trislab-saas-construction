import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";
import { Button, Input } from "@trislabcompany/framework-ui";
import { FieldError, FormSection } from "@/components/form-kit";
import { NumberInput } from "@/components/number-input";
import { newId } from "@/mocks/util";

export type LineRow = { id: string; description: string; quantity: number; unit: string };

/**
 * What was brought or is wanted, line by line (a delivery note, an order). On a phone the description has the whole width
 * and the quantity, the unit and the bin stand under it; from `sm` up a line is one row.
 */
export function LineRows({ title, lines, onChange, error }: { title: string; lines: LineRow[]; onChange: (lines: LineRow[]) => void; error?: string | false }) {
  const { t } = useTranslation("construction");
  const change = (id: string, patch: Partial<LineRow>) => onChange(lines.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  return (
    <FormSection title={title}>
      <ul className="space-y-4 sm:space-y-2">
        {lines.map((line, index) => (
          <li key={line.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-[1fr_7rem_6rem_auto]">
            <div className="max-sm:col-span-3">
              <Input
                value={line.description}
                aria-label={t("deliveries.form.lineDescription", { n: index + 1 })}
                placeholder={t("deliveries.form.lineDescription", { n: index + 1 })}
                aria-invalid={Boolean(error) && index === 0}
                onChange={(e) => change(line.id, { description: e.target.value })}
              />
            </div>
            <div>
              <NumberInput value={line.quantity} label={t("deliveries.form.lineQuantity", { n: index + 1 })} onCommit={(quantity) => change(line.id, { quantity })} />
            </div>
            <Input value={line.unit} aria-label={t("deliveries.form.lineUnit", { n: index + 1 })} onChange={(e) => change(line.id, { unit: e.target.value })} />
            <Button type="button" variant="ghost" size="icon" aria-label={t("deliveries.form.removeLine", { n: index + 1 })} disabled={lines.length === 1} onClick={() => onChange(lines.filter((l) => l.id !== line.id))}>
              <Trash2 aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      {error && <FieldError>{error}</FieldError>}
      <Button type="button" variant="outline" onClick={() => onChange([...lines, { id: newId("l"), description: "", quantity: 1, unit: "kos" }])}>
        <Plus aria-hidden="true" />
        {t("deliveries.form.addLine")}
      </Button>
    </FormSection>
  );
}
