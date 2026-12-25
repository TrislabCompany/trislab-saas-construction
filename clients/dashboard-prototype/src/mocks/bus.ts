// The events between the modules, in memory and at once. It stands for the Outbox and the broker of the backend: a
// module publishes what happened, with ids and the changed fields; every module that keeps a snapshot of it follows.
import type { AppEvent, EventType } from "@/mocks/contracts";

type Handler<T extends EventType> = (event: Extract<AppEvent, { type: T }>) => void;
const handlers = new Map<EventType, Handler<EventType>[]>();

export function on<T extends EventType>(type: T, handler: Handler<T>) {
  handlers.set(type, [...(handlers.get(type) ?? []), handler as unknown as Handler<EventType>]);
}

export function publish(event: AppEvent) {
  for (const handler of handlers.get(event.type) ?? []) handler(event);
}
