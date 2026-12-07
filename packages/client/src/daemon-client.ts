import type { AgentProvider, AgentSessionConfig } from "@getpaseo/protocol/agent-types";
import type { CheckoutCommitFile, SessionOutboundMessage } from "@getpaseo/protocol/messages";
import type {
  ActionConfig,
  AutomationSourceOverrides,
  AutomationTrigger,
  ScheduleCadence,
  ScheduleTarget,
  TriggerEvent,
} from "@getpaseo/protocol/schedule/types";
import {
  DaemonClientCore,
  type DaemonClientConfig,
  type InspectScheduleOptions,
} from "./daemon-client-core.js";
import { strictProtocolCodec } from "./daemon-protocol-codec-strict.js";

export * from "./daemon-client-core.js";

export interface CreateScheduleOptions {
  prompt: string;
  name?: string | null;
  cadence: ScheduleCadence;
  triggers?: AutomationTrigger[];
  eventRateLimit?: number;
  target:
    | Extract<ScheduleTarget, { type: "action" }>
    | {
        type: "self";
        agentId: string;
      }
    | {
        type: "agent";
        agentId: string;
      }
    | {
        type: "new-agent";
        config: {
          provider: AgentProvider;
          cwd?: string;
          workspaceId?: string;
          modeId?: string;
          model?: string;
          thinkingOptionId?: string;
          archiveOnFinish?: boolean;
          isolation?: "local" | "worktree";
          title?: string | null;
          providerOptions?: AgentSessionConfig["providerOptions"];
          systemPrompt?: string;
          mcpServers?: AgentSessionConfig["mcpServers"];
        };
      };
  maxRuns?: number;
  expiresAt?: string;
  runOnCreate?: boolean;
  /** Send each run's result to this plugin channel. */
  delivery?: { channel: string; to: string };
  requestId?: string;
}
export interface UpdateScheduleNewAgentConfig {
  provider?: string;
  model?: string | null;
  modeId?: string | null;
  thinkingOptionId?: string | null;
  archiveOnFinish?: boolean;
  isolation?: "local" | "worktree";
  cwd?: string;
  workspaceId?: string | null;
}
export interface UpdateScheduleOptions {
  id: string;
  name?: string | null;
  prompt?: string;
  cadence?: ScheduleCadence;
  triggers?: AutomationTrigger[];
  actionConfig?: ActionConfig;
  eventRateLimit?: number | null;
  newAgentConfig?: UpdateScheduleNewAgentConfig;
  maxRuns?: number | null;
  expiresAt?: string | null;
  /** `null` clears the delivery target. */
  delivery?: { channel: string; to: string } | null;
  requestId?: string;
}

type ScheduleCreatePayload = Extract<
  SessionOutboundMessage,
  { type: "schedule/create/response" }
>["payload"];

type ScheduleRunOncePayload = Extract<
  SessionOutboundMessage,
  { type: "schedule/run-once/response" }
>["payload"];

type ScheduleUpdatePayload = Extract<
  SessionOutboundMessage,
  { type: "schedule/update/response" }
>["payload"];

type ScheduleChannelsPayload = Extract<
  SessionOutboundMessage,
  { type: "schedule/channels/response" }
>["payload"];

export class DaemonClient extends DaemonClientCore {
  constructor(config: DaemonClientConfig) {
    super({
      ...config,
      protocolCodec: config.protocolCodec ?? strictProtocolCodec,
    });
  }

  // Fork RPCs use the core request path for codec validation and response correlation.
  async getCommitFiles(
    cwd: string,
    sha: string,
    requestId?: string,
  ): Promise<{ files: CheckoutCommitFile[] }> {
    const payload =
      await this["sendNamespacedCorrelatedSessionRequest"]<"checkout.commits.files.response">({
        requestId,
        message: {
          type: "checkout.commits.files.request",
          cwd,
          sha,
        },
        timeout: 60000,
      });
    if (payload.error) {
      throw new Error(payload.error.message);
    }
    return { files: payload.files };
  }

  override async scheduleCreate(options: CreateScheduleOptions): Promise<ScheduleCreatePayload> {
    return this["sendCorrelatedSessionRequest"]({
      requestId: options.requestId,
      message: {
        type: "schedule/create",
        prompt: options.prompt,
        cadence: options.cadence,
        triggers: options.triggers,
        target: options.target,
        eventRateLimit: options.eventRateLimit,
        ...(options.name ? { name: options.name } : {}),
        ...(typeof options.maxRuns === "number" ? { maxRuns: options.maxRuns } : {}),
        ...(options.expiresAt ? { expiresAt: options.expiresAt } : {}),
        ...(typeof options.runOnCreate === "boolean" ? { runOnCreate: options.runOnCreate } : {}),
        ...(options.delivery ? { delivery: options.delivery } : {}),
      },
      responseType: "schedule/create/response",
    });
  }

  /** Outbound channels plugins offer as schedule delivery targets, with their destinations. */
  async scheduleChannels(requestId?: string): Promise<ScheduleChannelsPayload> {
    return this["sendCorrelatedSessionRequest"]({
      requestId,
      message: { type: "schedule/channels" },
      responseType: "schedule/channels/response",
    });
  }

  async scheduleSources(
    operation: "list" | "scan" | "show" | "enable" | "disable" | "set" | "forget",
    options: {
      id?: string;
      fingerprint?: string;
      overrides?: AutomationSourceOverrides;
    } = {},
  ) {
    switch (operation) {
      case "list":
        return this["sendCorrelatedSessionRequest"]({
          message: { type: "schedule.sources.list.request", ...options },
          responseType: "schedule.sources.list.response",
        });
      case "scan":
        return this["sendCorrelatedSessionRequest"]({
          message: { type: "schedule.sources.scan.request", ...options },
          responseType: "schedule.sources.scan.response",
        });
      case "show":
        return this["sendCorrelatedSessionRequest"]({
          message: { type: "schedule.sources.show.request", ...options },
          responseType: "schedule.sources.show.response",
        });
      case "enable":
        return this["sendCorrelatedSessionRequest"]({
          message: { type: "schedule.sources.enable.request", ...options },
          responseType: "schedule.sources.enable.response",
        });
      case "disable":
        return this["sendCorrelatedSessionRequest"]({
          message: { type: "schedule.sources.disable.request", ...options },
          responseType: "schedule.sources.disable.response",
        });
      case "set":
        return this["sendCorrelatedSessionRequest"]({
          message: { type: "schedule.sources.set.request", ...options },
          responseType: "schedule.sources.set.response",
        });
      case "forget":
        return this["sendCorrelatedSessionRequest"]({
          message: { type: "schedule.sources.forget.request", ...options },
          responseType: "schedule.sources.forget.response",
        });
    }
  }

  async scheduleActions(requestId?: string) {
    return this["sendCorrelatedSessionRequest"]({
      requestId,
      message: { type: "schedule/actions" },
      responseType: "schedule/actions/response",
    });
  }

  async scheduleTriggers(requestId?: string) {
    return this["sendCorrelatedSessionRequest"]({
      requestId,
      message: { type: "schedule/triggers" },
      responseType: "schedule/triggers/response",
    });
  }

  override async scheduleRunOnce(
    options: InspectScheduleOptions & { event?: TriggerEvent },
  ): Promise<ScheduleRunOncePayload> {
    return this["sendCorrelatedSessionRequest"]({
      requestId: options.requestId,
      message: {
        type: "schedule/run-once",
        scheduleId: options.id,
        event: options.event,
      },
      responseType: "schedule/run-once/response",
    });
  }

  override async scheduleUpdate(options: UpdateScheduleOptions): Promise<ScheduleUpdatePayload> {
    return this["sendCorrelatedSessionRequest"]({
      requestId: options.requestId,
      message: {
        type: "schedule/update",
        scheduleId: options.id,
        triggers: options.triggers,
        actionConfig: options.actionConfig,
        eventRateLimit: options.eventRateLimit,
        ...(options.name !== undefined ? { name: options.name } : {}),
        ...(options.prompt !== undefined ? { prompt: options.prompt } : {}),
        ...(options.cadence !== undefined ? { cadence: options.cadence } : {}),
        ...(options.newAgentConfig !== undefined ? { newAgentConfig: options.newAgentConfig } : {}),
        ...(options.maxRuns !== undefined ? { maxRuns: options.maxRuns } : {}),
        ...(options.expiresAt !== undefined ? { expiresAt: options.expiresAt } : {}),
        ...(options.delivery !== undefined ? { delivery: options.delivery } : {}),
      },
      responseType: "schedule/update/response",
    });
  }
}
