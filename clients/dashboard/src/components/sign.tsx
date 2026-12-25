import { Ban, Check, type LucideIcon } from "lucide-react";
import { cn } from "@trislabcompany/framework-ui";

// The signs of the app are the safety signs every person on a site knows (ISO 7010): the shape, the colour and the word
// say the same thing, so a status is read without the language and without seeing colours. The styles are in
// styles/components.css; framework-ui's Badge gets the same shapes there.

export type SignKind =
  /** Blue circle: do this, or it is under way. */
  | "do"
  /** Yellow triangle: look at this. */
  | "watch"
  /** Green square: done, in order. */
  | "safe"
  /** Red octagon: stop, a problem. */
  | "stop"
  /** Open ring: nothing has happened yet. */
  | "none";

const CLASS: Record<SignKind, string> = { do: "sign-do", watch: "sign-watch", safe: "sign-safe", stop: "sign-stop", none: "sign-none" };
const GLYPH: Partial<Record<SignKind, LucideIcon>> = { safe: Check, stop: Ban };

/** A sign without its word: only next to text that says the same. */
export function Sign({ kind, className }: { kind: SignKind; className?: string }) {
  const Glyph = GLYPH[kind];
  return (
    <span className={cn("sign", CLASS[kind], className)} aria-hidden="true">
      {kind === "watch" ? <span className="translate-y-[12%] text-[0.7em] font-bold leading-none">!</span> : Glyph && <Glyph />}
    </span>
  );
}
