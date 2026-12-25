// The events between the modules, in memory and at once. It stands for the Outbox and the broker of the backend: a
// module publishes what happened, with ids and the changed fields; every module that keeps a snapshot of it follows.
import { createBus } from "@trislabcompany/framework-ui-prototype";
import type { AppEvent } from "@/mocks/contracts";

export const { on, publish } = createBus<AppEvent>();
