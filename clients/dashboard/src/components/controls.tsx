import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** The browser's own select, for a short list on a phone. Its height, radius and focus ring come from styles/components.css. */
export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn("w-full rounded-[var(--radius)] border border-input bg-background px-3 text-base", className)} {...props} />;
}
