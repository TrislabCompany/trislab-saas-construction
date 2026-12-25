import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@trislabcompany/framework-ui";
import { useCanOpen } from "@/hooks/use-can-open";
import { Sign, type SignKind } from "@/components/sign";

// The figures and small charts of the overview pages. Plain HTML, coloured from the theme, and every chart has its
// numbers as text as well, so nothing is told by colour alone and a screen reader reads the same story.

export type Series = { key: string; label: string; className: string };
export type BarRow = { label: string; values: Record<string, number> };

/** Grouped vertical bars: one group per row, one bar per series. `format` writes a value in words (the label of a bar). */
export function BarChart({ title, rows, series, format, height = 176 }: { title: string; rows: BarRow[]; series: Series[]; format: (value: number) => string; height?: number }) {
  const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => r.values[s.key] ?? 0)));
  const summary = rows.map((r) => `${r.label}: ${series.map((s) => `${s.label} ${format(r.values[s.key] ?? 0)}`).join(", ")}`).join("; ");
  return (
    <figure className="min-w-0 space-y-3">
      <figcaption className="sr-only">{title}</figcaption>
      {series.length > 1 && (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <span className={cn("size-3 rounded-[2px]", s.className)} aria-hidden="true" />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      {/* A scrolling region must be reachable by keyboard (axe: scrollable-region-focusable). */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="overflow-x-auto pb-1" role="region" aria-label={title} tabIndex={0}>
        <div role="img" aria-label={summary} className="flex min-w-full items-end gap-1 border-b border-border-strong" style={{ height }}>
          {rows.map((r) => (
            <div key={r.label} className="flex min-w-5 flex-1 items-end justify-center gap-0.5" style={{ height: "100%" }}>
              {series.map((s) => {
                const value = r.values[s.key] ?? 0;
                return <span key={s.key} title={`${r.label}, ${s.label}: ${format(value)}`} className={cn("block w-full max-w-6 rounded-t-[2px]", s.className)} style={{ height: `${Math.max(value > 0 ? 2 : 0, (value / max) * 100)}%` }} />;
              })}
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="mt-1.5 flex gap-1 text-xs text-muted-foreground">
          {rows.map((r) => (
            <span key={r.label} className="min-w-5 flex-1 truncate text-center">
              {r.label}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}

const TONE: Record<"good" | "bad" | "warn", SignKind> = { good: "safe", bad: "stop", warn: "watch" };

/**
 * One figure with its name. On a phone it is a line (the name, then the figure), so four of them are read without
 * scrolling; from `sm` up the figure stands under its name. `tone` puts the safety sign beside it.
 */
export function StatTile({ label, value, hint, tone, to, row }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "good" | "bad" | "warn"; /** The page behind the figure. */ to?: string; /** A line on every screen, for a narrow column. */ row?: boolean }) {
  const canOpen = useCanOpen();
  const inner = (
    <>
      <span className={cn("min-w-0 flex-[1_1_7rem]", !row && "sm:flex-none")}>
        <span className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
          {tone && <Sign kind={TONE[tone]} />}
          {label}
        </span>
        {hint && <span className={cn("block text-sm text-muted-foreground", !row && "sm:hidden")}>{hint}</span>}
      </span>
      <span className={cn("shrink-0 font-display text-xl font-bold tabular-nums", !row && "sm:mt-1 sm:block sm:text-3xl")}>{value}</span>
      {hint && !row && <span className="mt-0.5 hidden text-sm text-muted-foreground sm:block">{hint}</span>}
    </>
  );
  const box = cn("flex flex-wrap items-baseline justify-between gap-x-4 border-t border-border pt-3", !row && "sm:block");
  return to && canOpen(to) ? (
    <Link to={to} className={cn(box, "min-h-[var(--control-h)] hover:border-foreground")}>
      {inner}
    </Link>
  ) : (
    <div className={box}>{inner}</div>
  );
}

/** A bar that shows a share (0–100) with its words next to it. */
export function ShareBar({ label, value, total, text, className = "bg-foreground" }: { label: string; value: number; total: number; text: string; className?: string }) {
  const percent = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 font-semibold">{label}</span>
        <span className="shrink-0 tabular-nums text-muted-foreground">{text}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-4" role="presentation">
        <div className={cn("h-full rounded-full", className)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** A titled part of a page: a heading and its content, set apart by space and not by a box. */
export function Panel({ id, title, children, action }: { id: string; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id={id} className="font-display text-xl font-bold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
