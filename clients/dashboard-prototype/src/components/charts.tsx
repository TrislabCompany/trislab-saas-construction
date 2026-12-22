import type { ReactNode } from "react";
import { cn } from "@trislabcompany/framework-ui";

// The small charts the overview pages share. Plain HTML, coloured from the theme, and every chart has its numbers as
// text as well (a table or a label), so nothing is told by colour alone and a screen reader reads the same story.

export type Series = { key: string; label: string; className: string };
export type BarRow = { label: string; values: Record<string, number> };

/** Grouped vertical bars: one group per row, one bar per series. `format` writes a value in words (the label of a bar). */
export function BarChart({ title, rows, series, format, height = 176 }: { title: string; rows: BarRow[]; series: Series[]; format: (value: number) => string; height?: number }) {
  const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => r.values[s.key] ?? 0)));
  const summary = rows.map((r) => `${r.label}: ${series.map((s) => `${s.label} ${format(r.values[s.key] ?? 0)}`).join(", ")}`).join("; ");
  return (
    <figure className="min-w-0 space-y-2">
      <figcaption className="sr-only">{title}</figcaption>
      <ul className="flex flex-wrap gap-4 text-sm">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className={cn("size-3 rounded-sm", s.className)} aria-hidden="true" />
            {s.label}
          </li>
        ))}
      </ul>
      {/* A scrolling region must be reachable by keyboard (axe: scrollable-region-focusable). */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="overflow-x-auto pb-1" role="region" aria-label={title} tabIndex={0}>
        <div role="img" aria-label={summary} className="flex min-w-full items-end gap-1.5 border-b border-border-strong px-1" style={{ height }}>
          {rows.map((r) => (
            <div key={r.label} className="flex min-w-6 flex-1 items-end justify-center gap-0.5" style={{ height: "100%" }}>
              {series.map((s) => {
                const value = r.values[s.key] ?? 0;
                return <span key={s.key} title={`${r.label} · ${s.label}: ${format(value)}`} className={cn("block w-full max-w-5 rounded-t-sm", s.className)} style={{ height: `${Math.max(value > 0 ? 2 : 0, (value / max) * 100)}%` }} />;
              })}
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="mt-1 flex gap-1.5 px-1 text-xs text-muted-foreground">
          {rows.map((r) => (
            <span key={r.label} className="min-w-6 flex-1 truncate text-center">
              {r.label}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}

/** One figure with its name, for the top of an overview. `tone` colours only the edge; the sign or words tell the rest. */
export function StatTile({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "good" | "bad" | "warn" }) {
  return (
    <div className={cn("rounded-md border border-border bg-card p-4", tone && "border-l-4", tone === "good" && "border-l-success", tone === "bad" && "border-l-destructive", tone === "warn" && "border-l-mark")}>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** A bar that shows a share (0–100) with its words next to it. */
export function ShareBar({ label, value, total, text, className = "bg-primary" }: { label: string; value: number; total: number; text: string; className?: string }) {
  const percent = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium">{label}</span>
        <span className="shrink-0 tabular-nums text-muted-foreground">{text}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface-4" role="presentation">
        <div className={cn("h-full rounded-full", className)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** A titled block of an overview. */
export function Panel({ id, title, children, action }: { id: string; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3 rounded-md border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="font-display text-xl font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
