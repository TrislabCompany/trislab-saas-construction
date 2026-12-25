import type { ReactNode } from "react";
import { SseEventsContext, SseStatusContext, type SseEventsValue, type SseStatusValue } from "@/sse/sse-context";

// The dashboard's provider reads a server-sent event stream. The prototype has no server: this one is connected and
// silent (docs/prototypes.md).
const status: SseStatusValue = { status: "connected", eventCount: 0 };
const events: SseEventsValue = { events: [] };

export function SseProvider({ children }: { children: ReactNode }) {
  return (
    <SseStatusContext.Provider value={status}>
      <SseEventsContext.Provider value={events}>{children}</SseEventsContext.Provider>
    </SseStatusContext.Provider>
  );
}
