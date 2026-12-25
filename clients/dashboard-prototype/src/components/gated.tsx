import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router-dom";
import { useCanOpen } from "@/hooks/use-can-open";

// A link to a page the person may not open is never shown as a link: the menu already hides it, and a button or a link on
// another page must follow the same gate (`canOpen` reads the permission the menu item and the route guard use).

/** Shows `children` (a button, a tile, a panel) only to a person who may open `to`. */
export function Gate({ to, children }: { to: string; children: ReactNode }) {
  const can = useCanOpen();
  return can(to) ? <>{children}</> : null;
}

/**
 * A `Link` that is a link only for a person who may open it; otherwise it is gone (a button, a "see all" link) or, with
 * `plain`, just its text (the name of a customer stays readable, it is not a way in).
 */
export function GLink({ to, plain, ...props }: ComponentProps<typeof Link> & { to: string; plain?: boolean }) {
  const can = useCanOpen();
  if (can(to)) return <Link to={to} {...props} />;
  return plain ? <span>{props.children}</span> : null;
}
