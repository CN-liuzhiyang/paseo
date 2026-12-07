import { expect, test, vi } from "vitest";
import { createTestLogger } from "../../../../test-utils/test-logger.js";
import type { AgentManager } from "../../agent-manager.js";
import type { AgentMessageDelivery } from "../../agent-messages/index.js";
import { AgentStorage } from "../../agent-storage.js";
import { createFinishObservation } from "./observation.js";

type LiveAgent = NonNullable<ReturnType<AgentManager["getAgent"]>>;
interface Child {
  lifecycle: LiveAgent["lifecycle"];
  session?: Pick<LiveAgent["session"], "canStopRuntime" | "hasPendingWakeup">;
}

const record = { id: "watch", callerAgentId: "parent", childAgentId: "child" };

function observeChild(initialAgent: Child | null, queued = false) {
  let current = initialAgent;
  const logger = createTestLogger();
  const hasPendingTurnWork = vi.fn(() => current?.lifecycle === "running");
  const hasPendingWakeup = vi.fn(() => current?.session?.hasPendingWakeup?.() ?? false);
  const hasPending = vi.fn(() => queued);
  const observation = createFinishObservation({
    agentManager: { hasPendingTurnWork, hasPendingWakeup } as unknown as AgentManager,
    agentStorage: new AgentStorage(".", logger),
    messages: () => ({ hasPending }) as AgentMessageDelivery,
    waitForResume: async () => {},
    hosts: () => {
      throw new Error("Unexpected host lookup");
    },
    serverId: "local",
    logger,
  });
  return {
    ...observation,
    hasPendingTurnWork,
    hasPendingWakeup,
    hasPending,
    replaceAgent(agent: Child | null) {
      current = agent;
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

  expect(child.pendingWork(record)).toEqual(["background work"]);
  expect(canStopRuntime).not.toHaveBeenCalled();
});

test("a provider without a pending wakeup reports no work", () => {
  const child = observeChild({ lifecycle: "idle", session: {} });

  expect(child.pendingWork(record)).toEqual([]);
});

test("a child without a live runtime can still have queued messages", () => {
  const child = observeChild(null, true);

  expect(child.pendingWork(record)).toEqual(["queued messages"]);
});

test("only a running lifecycle contributes a turn", () => {
  const child = observeChild({ lifecycle: "running" });
  expect(child.pendingWork(record)).toEqual(["turn"]);

  for (const lifecycle of ["initializing", "idle", "error"] as const) {
    child.replaceAgent({ lifecycle });
    expect(child.pendingWork(record)).toEqual([]);
  }
});

test("the next check reads current lifecycle, wakeup and queue state for the child", () => {
  const agent: Child = { lifecycle: "idle" };
  const child = observeChild(agent);
  expect(child.pendingWork(record)).toEqual([]);

  agent.lifecycle = "running";
  agent.session = { hasPendingWakeup: () => true };
  child.hasPending.mockReturnValue(true);
  expect(child.pendingWork(record)).toEqual(["turn", "background work", "queued messages"]);
  expect(child.hasPendingTurnWork).toHaveBeenLastCalledWith(record.childAgentId);
  expect(child.hasPendingWakeup).toHaveBeenLastCalledWith(record.childAgentId);
  expect(child.hasPending).toHaveBeenLastCalledWith(record.childAgentId, {
    includeNotifications: false,
  });
});

test("a replaced session's wakeup does not carry over to the current session", () => {
  const child = observeChild({ lifecycle: "idle", session: { hasPendingWakeup: () => true } });
  expect(child.pendingWork(record)).toEqual(["background work"]);

  child.replaceAgent({ lifecycle: "idle", session: { hasPendingWakeup: () => false } });
  expect(child.pendingWork(record)).toEqual([]);
});

test("a remote child does not use local activity for a matching agent ID", () => {
  const child = observeChild({ lifecycle: "running" }, true);

  expect(child.pendingWork({ ...record, serverId: "remote" })).toEqual([]);
  expect(child.hasPendingTurnWork).not.toHaveBeenCalled();
  expect(child.hasPendingWakeup).not.toHaveBeenCalled();
  expect(child.hasPending).not.toHaveBeenCalled();
  expect(child.pendingWork({ ...record, serverId: "local" })).toEqual(["turn", "queued messages"]);
});
