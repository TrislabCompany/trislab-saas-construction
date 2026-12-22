import * as React from "react";
import { useTranslation } from "react-i18next";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The prototype's dialog: it replaces the dashboard's `components/ui/dialog.tsx` (same exports, so every dialog of the
 * dashboard picks the new look up) and is a candidate for `framework-ui`.
 *
 * A dialog is three bands that share one left edge: the header (an optional icon tile, the title, one line of help),
 * the body (the fields, `DialogBody`) and the footer (the answers, on a tinted strip). Fields always sit inside
 * `DialogBody`, never loose between the header and the footer. On a phone the dialog rises from the bottom edge, so the
 * thumb reaches the buttons; from `sm` up it is centred.
 */

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogClose = DialogPrimitive.Close;

export const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    data-slot="dialog-overlay"
    className={cn(
      "fixed inset-0 z-50 bg-[color-mix(in_oklab,var(--shadow-color)_55%,transparent)] backdrop-blur-[3px]",
      "data-[state=open]:animate-tl-overlay-in data-[state=closed]:animate-tl-overlay-out",
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = "DialogOverlay";

export const DialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => {
  const { t } = useTranslation();
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        data-slot="dialog-content"
        className={cn(
          // A phone: a sheet on the bottom edge. A larger screen: a card in the middle.
          "fixed inset-x-0 bottom-0 z-50 grid max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto overscroll-contain rounded-t-2xl",
          "border border-border-strong bg-card shadow-2xl outline-none",
          "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl",
          "data-[state=open]:animate-tl-dialog-in data-[state=closed]:animate-tl-dialog-out",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          data-slot="dialog-close"
          aria-label={t("close")}
          className={cn(
            "absolute right-2.5 top-2.5 flex size-11 cursor-pointer items-center justify-center rounded-lg",
            "text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
            "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            "[&_svg]:pointer-events-none [&_svg]:shrink-0",
          )}
        >
          <X className="size-5" aria-hidden="true" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = "DialogContent";

/** The top band. `icon` (a lucide icon) draws a tile in the brand colour that says what kind of dialog it is. */
export function DialogHeader({
  className,
  icon: Icon,
  tone = "brand",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>; tone?: "brand" | "danger" }) {
  return (
    <div className={cn("flex items-start gap-4 px-6 pb-4 pt-6 pr-16 text-left", className)} {...props}>
      {Icon && (
        <span
          className={cn(
            "mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl",
            tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary",
          )}
          aria-hidden="true"
        >
          <Icon className="size-5" aria-hidden={true} />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">{children}</div>
    </div>
  );
}

/** The bottom band: the answers, on a tinted strip. Cancel first, the main answer last (on a phone: on top). */
export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 rounded-b-2xl border-t border-border bg-secondary px-6 py-4",
        "sm:flex-row sm:justify-end sm:gap-3",
        className,
      )}
      {...props}
    />
  );
}

export const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title ref={ref} className={cn("font-display text-xl font-semibold leading-tight", className)} {...props} />
));
DialogTitle.displayName = "DialogTitle";

export const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description ref={ref} className={cn("text-base leading-relaxed text-muted-foreground", className)} {...props} />
));
DialogDescription.displayName = "DialogDescription";

/** The middle band: the fields, on the header's left edge, with an even gap between them. */
export function DialogBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("space-y-4 px-6 pb-6 pt-1", className)} {...props} />;
}

// ─────────────────────────────────────────────────────────────────────────
// Sheet: the edge-anchored variant, kept as the dashboard has it (the phone's menu drawer).
// ─────────────────────────────────────────────────────────────────────────

type SheetSide = "left" | "right" | "top" | "bottom";

const sheetSideClasses: Record<SheetSide, string> = {
  left: "inset-y-0 left-0 h-full w-[min(20rem,85vw)] border-r data-[state=open]:animate-tl-sheet-in-left data-[state=closed]:animate-tl-sheet-out-left",
  right: "inset-y-0 right-0 h-full w-[min(20rem,85vw)] border-l data-[state=open]:animate-tl-sheet-in-right data-[state=closed]:animate-tl-sheet-out-right",
  top: "inset-x-0 top-0 w-full max-h-[85vh] border-b data-[state=open]:animate-tl-sheet-in-top data-[state=closed]:animate-tl-sheet-out-top",
  bottom: "inset-x-0 bottom-0 w-full max-h-[85vh] border-t data-[state=open]:animate-tl-sheet-in-bottom data-[state=closed]:animate-tl-sheet-out-bottom",
};

export const SheetContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    side?: SheetSide;
    /** Render the built-in close button. Defaults to true. */
    showClose?: boolean;
  }
>(({ className, children, side = "right", showClose = true, ...props }, ref) => {
  const { t } = useTranslation();
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "fixed z-50 flex flex-col bg-[var(--color-surface-1)] border-[var(--color-border)] shadow-[var(--shadow-lift)]",
          sheetSideClasses[side],
          className,
        )}
        {...props}
      >
        {children}
        {showClose && (
          <DialogPrimitive.Close
            aria-label={t("close")}
            className={cn(
              "absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-md",
              "text-[var(--color-muted-foreground)] transition-colors",
              "hover:bg-[var(--color-accent)] hover:text-[var(--color-foreground)]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
            )}
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
SheetContent.displayName = "SheetContent";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
