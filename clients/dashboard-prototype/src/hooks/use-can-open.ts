import { useAuth } from "@/auth/use-auth";
import { canOpen } from "@/lib/permissions";

/** True when the signed-in person may open the page at `path`. */
export function useCanOpen() {
  const { user } = useAuth();
  const permissions = user?.permissions ?? [];
  return (path: string) => canOpen(permissions, path);
}
