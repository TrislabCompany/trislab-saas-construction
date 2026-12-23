import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DEFAULT_PAGE_SIZES, PAGE_SIZE_LIMITS, setPageSizes, usePageSizes } from "@/lib/page-size";

// The rows per page, one of the person's own choices on the Appearance page (laid over the dashboard's empty slot).
function SizeField({ label, value, onCommit }: { label: string; value: number; onCommit: (n: number) => void }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text === null) return;
    const n = Number.parseInt(text, 10);
    if (Number.isFinite(n)) onCommit(n);
    setText(null);
  };
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={PAGE_SIZE_LIMITS.min}
        max={PAGE_SIZE_LIMITS.max}
        value={text ?? String(value)}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="h-[var(--control-h)] w-32 text-base"
      />
    </div>
  );
}

export function AppearanceExtras() {
  const { t } = useTranslation("common");
  const sizes = usePageSizes();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("pager.setting.title")}</CardTitle>
        <CardDescription>{t("pager.setting.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 px-6 pb-5 pt-1">
        <div className="flex flex-wrap gap-6">
          <SizeField label={t("pager.setting.desktop")} value={sizes.desktop} onCommit={(desktop) => setPageSizes({ desktop })} />
          <SizeField label={t("pager.setting.phone")} value={sizes.phone} onCommit={(phone) => setPageSizes({ phone })} />
        </div>
        <p className="text-sm text-muted-foreground">{t("pager.setting.hint")}</p>
        <Button variant="outline" onClick={() => setPageSizes({ desktop: DEFAULT_PAGE_SIZES.desktop, phone: DEFAULT_PAGE_SIZES.phone })}>
          {t("pager.setting.reset")}
        </Button>
      </CardContent>
    </Card>
  );
}
