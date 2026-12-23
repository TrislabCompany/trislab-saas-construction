import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { LEAVES, TREE, permissionName, type Kind, type PermFeature, type PermModule } from "@/lib/permissions";

// The permissions of a role as the tree they are: module > feature > component, with read and write at every node.
// Modules and features fold open and shut. A box at a module or feature chooses everything below it; write includes
// read, and a component needs the read of its feature. The permissions themselves are fixed (src/lib/permissions.ts):
// the tree only chooses which of them the role holds.

type Props = {
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  /** The role cannot be changed (the owner's): the boxes show and do not respond. */
  disabled?: boolean;
};

type Cell = "all" | "some" | "none";

const cellOf = (names: string[], selected: ReadonlySet<string>): Cell => {
  if (names.length === 0) return "none";
  const n = names.filter((x) => selected.has(x)).length;
  return n === 0 ? "none" : n === names.length ? "all" : "some";
};

function Box({ state, label, onToggle, disabled, absent }: { state: Cell; label: string; onToggle: () => void; disabled?: boolean; absent?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = state === "some";
  }, [state]);
  if (absent) return <span aria-hidden className="block w-6 text-center text-muted-foreground">–</span>;
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={state === "all"}
      disabled={disabled}
      onChange={onToggle}
      className="size-5 cursor-pointer accent-[var(--color-primary)] disabled:cursor-not-allowed"
    />
  );
}

/** The names of the permissions of a kind below a node: a module, a feature (with its components) or one component. */
const below = (module: string, feature: string | null, kind: Kind, component?: string) =>
  LEAVES.filter((l) => l.module === module && l.kind === kind && (feature === null || (l.feature === feature && (component === undefined || l.component === component)))).map((l) => l.name);

export function PermissionTree({ selected, onChange, disabled }: Props) {
  const { t, i18n } = useTranslation("access");
  const lng = i18n.language.startsWith("sl") ? "sl" : "en";
  const [openModules, setOpenModules] = useState<Set<string>>(() => new Set());
  const [openFeatures, setOpenFeatures] = useState<Set<string>>(() => new Set());

  const flip = (set: Set<string>, key: string) => {
    const next = new Set(set);
    if (!next.delete(key)) next.add(key);
    return next;
  };

  // Choosing a box: every permission of that kind below the node goes in or out, and the rules of read and write follow.
  const toggle = (names: string[], kind: Kind, state: Cell) => {
    const next = new Set(selected);
    const on = state !== "all";
    for (const n of names) {
      if (on) next.add(n);
      else next.delete(n);
    }
    if (on && kind === "write") {
      // Write includes read of the same node.
      for (const n of names) {
        const leaf = LEAVES.find((l) => l.name === n);
        const read = leaf && permissionName(leaf.module, leaf.feature, "read", leaf.component);
        if (read) next.add(read);
      }
    }
    if (on && kind === "read") {
      // A component's read needs the read of its feature.
      for (const n of names) {
        const leaf = LEAVES.find((l) => l.name === n);
        const parent = leaf?.component ? permissionName(leaf.module, leaf.feature, "read") : undefined;
        if (parent) next.add(parent);
      }
    }
    if (!on && kind === "read") {
      // No read, no write; and no read of a feature, no read of its components.
      for (const n of names) {
        const leaf = LEAVES.find((l) => l.name === n);
        if (!leaf) continue;
        const write = permissionName(leaf.module, leaf.feature, "write", leaf.component);
        if (write) next.delete(write);
        if (!leaf.component) for (const c of LEAVES.filter((x) => x.module === leaf.module && x.feature === leaf.feature && x.component)) next.delete(c.name);
      }
    }
    onChange(next);
  };

  const allModules = TREE.map((m) => m.id);
  const total = LEAVES.length;
  const held = LEAVES.filter((l) => selected.has(l.name)).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {t("tree.count", { held, total })}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setOpenModules(new Set(allModules));
              setOpenFeatures(new Set(TREE.flatMap((m) => m.features.filter((f) => f.components?.length).map((f) => `${m.id}/${f.id}`))));
            }}
            className="min-h-11 rounded-md border border-border-strong px-3 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {t("tree.expandAll")}
          </button>
          <button
            type="button"
            onClick={() => {
              setOpenModules(new Set());
              setOpenFeatures(new Set());
            }}
            className="min-h-11 rounded-md border border-border-strong px-3 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {t("tree.collapseAll")}
          </button>
        </div>
      </div>

      <div role="tree" aria-label={t("tree.label")} className="overflow-hidden rounded-md border border-border">
        <div className="grid grid-cols-[1fr_5.5rem_5.5rem] items-center gap-2 border-b border-border bg-surface-4/60 px-3 py-2 text-sm font-semibold sm:grid-cols-[1fr_7rem_7rem]">
          <span>{t("tree.what")}</span>
          <span className="text-center">{t("tree.read")}</span>
          <span className="text-center">{t("tree.write")}</span>
        </div>
        {TREE.map((m) => (
          <ModuleRow
            key={m.id}
            m={m}
            lng={lng}
            open={openModules.has(m.id)}
            onOpen={() => setOpenModules(flip(openModules, m.id))}
            openFeatures={openFeatures}
            onOpenFeature={(k) => setOpenFeatures(flip(openFeatures, k))}
            selected={selected}
            toggle={toggle}
            disabled={disabled}
          />
        ))}
      </div>
    </div>
  );
}

function ModuleRow({
  m,
  lng,
  open,
  onOpen,
  openFeatures,
  onOpenFeature,
  selected,
  toggle,
  disabled,
}: {
  m: PermModule;
  lng: "en" | "sl";
  open: boolean;
  onOpen: () => void;
  openFeatures: Set<string>;
  onOpenFeature: (key: string) => void;
  selected: ReadonlySet<string>;
  toggle: (names: string[], kind: Kind, state: Cell) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation("access");
  const reads = below(m.id, null, "read");
  const writes = below(m.id, null, "write");
  const held = LEAVES.filter((l) => l.module === m.id && selected.has(l.name)).length;
  const count = LEAVES.filter((l) => l.module === m.id).length;
  const r = cellOf(reads, selected);
  const w = cellOf(writes, selected);
  return (
    <div role="treeitem" aria-expanded={open} aria-selected={false} className="border-b border-border last:border-b-0">
      <div className="grid grid-cols-[1fr_5.5rem_5.5rem] items-center gap-2 bg-card px-3 py-2 sm:grid-cols-[1fr_7rem_7rem]">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`${open ? t("tree.collapse") : t("tree.expand")}: ${m[lng]}`}
          className="flex min-h-11 min-w-0 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ChevronRight className={cn("size-5 shrink-0 transition-transform", open && "rotate-90")} aria-hidden />
          <span className="font-display text-lg font-semibold">{m[lng]}</span>
          <span className="shrink-0 text-sm text-muted-foreground">{t("tree.moduleCount", { held, count })}</span>
        </button>
        <span className="flex justify-center">
          <Box state={r} label={t("tree.allRead", { name: m[lng] })} disabled={disabled} absent={reads.length === 0} onToggle={() => toggle(reads, "read", r)} />
        </span>
        <span className="flex justify-center">
          <Box state={w} label={t("tree.allWrite", { name: m[lng] })} disabled={disabled} absent={writes.length === 0} onToggle={() => toggle(writes, "write", w)} />
        </span>
      </div>
      {open && (
        <div role="group">
          {m.features.map((f) => (
            <FeatureRow
              key={f.id}
              m={m}
              f={f}
              lng={lng}
              open={openFeatures.has(`${m.id}/${f.id}`)}
              onOpen={() => onOpenFeature(`${m.id}/${f.id}`)}
              selected={selected}
              toggle={toggle}
              disabled={disabled}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FeatureRow({
  m,
  f,
  lng,
  open,
  onOpen,
  selected,
  toggle,
  disabled,
}: {
  m: PermModule;
  f: PermFeature;
  lng: "en" | "sl";
  open: boolean;
  onOpen: () => void;
  selected: ReadonlySet<string>;
  toggle: (names: string[], kind: Kind, state: Cell) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation("access");
  const hasComponents = (f.components?.length ?? 0) > 0;
  // The boxes of a feature choose the feature only: a component of it (the prices of a quote) has its own boxes, so
  // giving the feature never gives the component. Only the box of the whole module chooses everything below it.
  const own = (kind: Kind) => LEAVES.filter((l) => l.module === m.id && l.feature === f.id && l.kind === kind && l.component === undefined).map((l) => l.name);
  const reads = own("read");
  const writes = own("write");
  const r = cellOf(reads, selected);
  const w = cellOf(writes, selected);
  return (
    <div role="treeitem" aria-expanded={hasComponents ? open : undefined} aria-selected={false}>
      <div className="grid grid-cols-[1fr_5.5rem_5.5rem] items-center gap-2 border-t border-border bg-background px-3 py-1.5 sm:grid-cols-[1fr_7rem_7rem]">
        {hasComponents ? (
          <button
            type="button"
            onClick={onOpen}
            aria-label={`${open ? t("tree.collapse") : t("tree.expand")}: ${f[lng]}`}
            className="flex min-h-11 min-w-0 items-center gap-2 pl-7 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ChevronRight className={cn("size-4 shrink-0 transition-transform", open && "rotate-90")} aria-hidden />
            <span className="font-medium">{f[lng]}</span>
          </button>
        ) : (
          <span className="flex min-h-11 items-center pl-[3.25rem] font-medium">{f[lng]}</span>
        )}
        <span className="flex justify-center">
          <Box state={r} label={`${t("tree.read")}: ${f[lng]}`} disabled={disabled} absent={reads.length === 0} onToggle={() => toggle(reads, "read", r)} />
        </span>
        <span className="flex justify-center">
          <Box state={w} label={`${t("tree.write")}: ${f[lng]}`} disabled={disabled} absent={writes.length === 0} onToggle={() => toggle(writes, "write", w)} />
        </span>
      </div>
      {hasComponents &&
        open &&
        f.components!.map((c) => {
          const cr = below(m.id, f.id, "read", c.id);
          const cw = below(m.id, f.id, "write", c.id);
          const crs = cellOf(cr, selected);
          const cws = cellOf(cw, selected);
          return (
            <div key={c.id} role="treeitem" aria-selected={false} className="grid grid-cols-[1fr_5.5rem_5.5rem] items-center gap-2 border-t border-border bg-surface-4/40 px-3 py-1.5 sm:grid-cols-[1fr_7rem_7rem]">
              <span className="flex min-h-11 items-center pl-[4.75rem] text-muted-foreground">
                <span className="mr-2 text-xs">{t("tree.component")}</span>
                <span className="font-medium text-foreground">{c[lng]}</span>
              </span>
              <span className="flex justify-center">
                <Box state={crs} label={`${t("tree.read")}: ${f[lng]} › ${c[lng]}`} disabled={disabled} onToggle={() => toggle(cr, "read", crs)} />
              </span>
              <span className="flex justify-center">
                <Box state={cws} label={`${t("tree.write")}: ${f[lng]} › ${c[lng]}`} disabled={disabled} onToggle={() => toggle(cw, "write", cws)} />
              </span>
            </div>
          );
        })}
    </div>
  );
}
