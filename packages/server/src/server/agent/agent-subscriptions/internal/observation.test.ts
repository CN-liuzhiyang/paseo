import { expect, test, vi } from "vitest";
import { createTestLogger } from "../../../../test-utils/test-logger.js";
import type { AgentManager } from "../../agent-manager.js";
import { AgentStorage } from "../../agent-storage.js";
import {
  createAgentSubscriptions,
  createMemoryAgentSubscriptionStore,
  type SubscriptionMessages,
} from "../index.js";
import { createSubscriptionObservation } from "./observation.js";

type LiveAgent = NonNullable<ReturnType<AgentManager["getAgent"]>>;
interface Child {
  lifecycle: LiveAgent["lifecycle"];
  session?: Pick<LiveAgent["session"], "canStopRuntime" | "hasPendingWakeup">;
}

const targetAgentId = "child";
const subscriberAgentId = "parent";
const serverId = "local";

function observeChild(initialAgent: Child | null, queued = false) {
  let current = initialAgent;
  const logger = createTestLogger();
  const hasInFlightRun = vi.fn(() => current?.lifecycle === "running");
  const hasPendingWakeup = vi.fn(() => current?.session?.hasPendingWakeup?.() ?? false);
  const hasPending = vi.fn<SubscriptionMessages["hasPending"]>(() => queued);
  const messages: SubscriptionMessages = {
    async enqueue() {
      throw new Error("Unexpected notification enqueue");
    },
    hasPending,
    onEnqueued: () => () => {},
    onChange: () => () => {},
  };
  const observation = createSubscriptionObservation({
    agentManager: {
      hasInFlightRun,
      hasPendingWakeup,
      hasPendingPermissions: () => false,
      isRunTriggeredOnlyByNotificationFrom: () => false,
      getAgentBackgroundWorkSummary: () => undefined,
      subscribe: () => () => {},
    } as unknown as AgentManager,
    agentStorage: new AgentStorage(".", logger),
    messages: () => messages,
    waitForResume: async () => {},
    hosts: () => {
      throw new Error("Unexpected host lookup");
    },
    serverId,
    logger,
  });
  return {
    observation,
    hasInFlightRun,
    hasPendingWakeup,
    hasPending,
    replaceAgent(agent: Child | null) {
      current = agent;
    },
    createSubscriptions() {
      return createAgentSubscriptions({
        ...observation,
        store: createMemoryAgentSubscriptionStore(),
        messages: () => messages,
        callerIsActive: async () => true,
        serverId,
        logger,
        // With no stream activity, only the local subscription can see root work.
        open: async () => ({
          next: () => new Promise<never>(() => {}),
          close: async () => {},
        }),
      });
    },
  };
}

test.each([
  ["allows cleanup", async () => true],
  ["vetoes cleanup", async () => false],
  ["rejects", async () => Promise.reject(new Error("provider went away"))],
  ["never answers", () => new Promise<boolean>(() => {})],
] as const)("finish observation ignores a runtime cleanup probe that %s", (_name, probe) => {
  const canStopRuntime = vi.fn(probe);
  const child = observeChild({
    lifecycle: "idle",
    session: { canStopRuntime, hasPendingWakeup: () => true },
  });

  expect(child.observation.hasLocalRootWork(targetAgentId)).toBe(true);
  expect(child.hasPendingWakeup).toHaveBeenCalledWith(targetAgentId);
  expect(canStopRuntime).not.toHaveBeenCalled();
});

test("a provider without a pending wakeup reports no work", () => {
  const child = observeChild({ lifecycle: "idle", session: {} });

  expect(child.observation.hasLocalRootWork(targetAgentId)).toBe(false);
});

test("a child without a live runtime can still have queued messages", () => {
  const child = observeChild(null, true);

  expect(child.observation.hasLocalRootWork(targetAgentId)).toBe(true);
});

test("among lifecycle states alone, only running contributes a turn", () => {
  const child = observeChild({ lifecycle: "running" });
  expect(child.observation.hasLocalRootWork(targetAgentId)).toBe(true);

  for (const lifecycle of ["initializing", "idle", "error"] as const) {
    child.replaceAgent({ lifecycle });
    expect(child.observation.hasLocalRootWork(targetAgentId)).toBe(false);
  }
});

test("the next check reads current lifecycle, wakeup and queue state for the child", () => {
  const agent: Child = { lifecycle: "idle" };
  const child = observeChild(agent);
  const excludedNotificationFrom = new Set([subscriberAgentId]);
  const check = () => child.observation.hasLocalRootWork(targetAgentId, excludedNotificationFrom);
  expect(check()).toBe(false);

  agent.lifecycle = "running";
  expect(check()).toBe(true);
  expect(child.hasInFlightRun).toHaveBeenLastCalledWith(targetAgentId);

  agent.lifecycle = "idle";
  agent.session = { hasPendingWakeup: () => true };
  expect(check()).toBe(true);
  expect(child.hasPendingWakeup).toHaveBeenLastCalledWith(targetAgentId);

  agent.session = { hasPendingWakeup: () => false };
  child.hasPending.mockReturnValue(true);
  expect(check()).toBe(true);
  expect(child.hasPending).toHaveBeenLastCalledWith(targetAgentId, {
    excludeNotificationFrom: excludedNotificationFrom,
  });

  child.hasPending.mockReturnValue(false);
  expect(check()).toBe(false);
});

test("a replaced session's wakeup does not carry over to the current session", () => {
  const child = observeChild({ lifecycle: "idle", session: { hasPendingWakeup: () => true } });
  expect(child.observation.hasLocalRootWork(targetAgentId)).toBe(true);

  child.replaceAgent({ lifecycle: "idle", session: { hasPendingWakeup: () => false } });
  expect(child.observation.hasLocalRootWork(targetAgentId)).toBe(false);
});

test("a remote child does not use local activity for a matching agent ID", async () => {
  const child = observeChild({ lifecycle: "running" }, true);
  const subscriptions = child.createSubscriptions();
  try {
    await subscriptions.subscribe({ subscriberAgentId, targetAgentId, targetServerId: "remote" });
    expect(subscriptions.awaitedCount(subscriberAgentId)).toBe(0);
    expect(child.hasInFlightRun).not.toHaveBeenCalled();
    expect(child.hasPendingWakeup).not.toHaveBeenCalled();
    expect(child.hasPending).not.toHaveBeenCalled();

    await subscriptions.subscribe({ subscriberAgentId, targetAgentId, targetServerId: serverId });
    expect(subscriptions.awaitedCount(subscriberAgentId)).toBe(1);
    expect(child.hasInFlightRun).toHaveBeenCalledWith(targetAgentId);
  } finally {
    await subscriptions.close();
  }
});
