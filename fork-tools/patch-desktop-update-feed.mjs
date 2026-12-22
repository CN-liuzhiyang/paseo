#!/usr/bin/env node

import { readFileSync, writeFileSync } from "node:fs";

const repository = process.env.GITHUB_REPOSITORY ?? "";
if (
  !/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(repository) ||
  repository.toLowerCase() === "getpaseo/paseo"
) {
  console.error("Set GITHUB_REPOSITORY to the fork's owner/repository.");
  process.exit(1);
}

const [owner, repo] = repository.split("/");
const feedPath = new URL("../packages/desktop/src/features/app-update-feed.ts", import.meta.url);
const source = readFileSync(feedPath, "utf8");
const upstreamRepository =
  /^const REPOSITORY = \{ owner: "getpaseo", repo: "paseo" \} as const;$/gm;
const feedCall = /^  updater\.setFeedURL\(\{ provider: "github", \.\.\.REPOSITORY \}\);$/gm;

if (source.match(upstreamRepository)?.length !== 1 || source.match(feedCall)?.length !== 1) {
  console.error(
    "Expected one upstream REPOSITORY declaration and its setFeedURL call in app-update-feed.ts.",
  );
  process.exit(1);
}

const forkRepository = `const REPOSITORY = { owner: "${owner}", repo: "${repo}" } as const;`;
writeFileSync(feedPath, source.replace(upstreamRepository, forkRepository));
console.log(forkRepository);
