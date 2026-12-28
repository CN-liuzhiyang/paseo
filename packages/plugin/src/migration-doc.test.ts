import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { ProviderEventSchema } from "./server/provider.js";

const pluginReference = new URL("../../../public-docs/reference/plugins.md", import.meta.url);

describe("plugin SDK reference", () => {
  it("preserves usage metadata across the provider event boundary", () => {
    const event = {
      type: "session.usage",
      sessionId: "session",
      usage: {
        totalCostUsd: 0,
        costSource: "local-estimate",
        hasUnknownModelCost: false,
        tokenUsageScope: "session",
      },
    };
    expect(ProviderEventSchema.parse(event)).toEqual(event);
  });

  it("documents usage completeness and origin fields", async () => {
    const reference = await readFile(pluginReference, "utf8");
    for (const field of ["costSource", "hasUnknownModelCost", "tokenUsageScope"]) {
      expect(reference).toContain(`\`${field}\``);
    }
  });

  it("documents every client registration method", async () => {
    const contracts = await readFile(new URL("./client/contracts.ts", import.meta.url), "utf8");
    const context = /export interface PluginClientContext[^{]*{([\s\S]*?)\n}/.exec(contracts)?.[1];
    if (!context) throw new Error("PluginClientContext was not found");
    const methods = new Set(
      [...context.matchAll(/^\s+(add[A-Z]\w*)[<(]/gm)].map((match) => match[1]),
    );
    const reference = await readFile(pluginReference, "utf8");
    expect(methods.size).toBeGreaterThan(0);
    for (const method of methods) expect(reference).toContain(`client.${method}(`);
  });
});
