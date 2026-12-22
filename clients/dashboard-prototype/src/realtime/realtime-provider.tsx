import { useMemo, type ReactNode } from "react";
import { RealtimeContext, type RealtimeContextValue } from "@/realtime/realtime-context";

// The dashboard's provider opens a SignalR hub. The prototype has no server: this one answers "live" and never sends an
// event, so the shell shows what it shows when connected (docs/prototypes.md).
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const value = useMemo<RealtimeContextValue>(
    () => ({ status: "connected", on: () => () => undefined, invoke: () => Promise.resolve() }),
    [],
  );
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}
