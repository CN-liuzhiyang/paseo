# PaseoFork changelog

Releases of this fork, newest first. Each one names the upstream release it
carries; upstream's own notes for that version are in
[CHANGELOG.md](CHANGELOG.md).

The app's What's New sheet reads this file, so keep the shape it parses: `##`
starts a release, `###` starts a section, everything else is ordinary markdown.
The version must match the tag exactly — `fork-v1.0.2` is `## 1.0.2` — or the
sheet will not mark it as the one you are running.

## 1.13.0

Carries upstream Paseo v0.22.4. The previous fork release, 1.12.2, was based on upstream v0.22.1. See the full upstream notes for v0.22.2 through v0.22.4 in [CHANGELOG.md](CHANGELOG.md#0224---2026-12-22).

### Added

- A built-in Mistral Vibe provider, with plan usage in the Usage modal.
- Plugins can add compact icon buttons with badges to the sidebar footer.

### Improved

- Chats with long turns open faster.
- Pull request discovery and check polling are batched for GitHub Enterprise repositories on the same host.
- More settings, navigation and Git hints are translated into Simplified Chinese.

### Fixed

- Rewinding a message restores its attached images and files to the composer.
- Pasting content with both text and an image keeps both.
- Dictation no longer drops or duplicates speech when you stop it, and no longer sends an English instruction that biased other languages.
- On Windows and Linux, pressing Ctrl+W while Command Center is open no longer closes the window.
- Cross-host agent subscriptions reconnect after a dropped link and deliver missed completions.
- A corrupt `projects.json` is no longer overwritten as empty, and a failed agent metadata write no longer drops the ones queued after it.
- A tag with the same name as a branch no longer disrupts merging, pushing, creating a pull request or commit history.
- The first Claude Code tool call after automatic compaction no longer stays stuck as running.
- Rejections from Codex prompt hooks now show their reason.
- Gateway-prefixed Claude model IDs offer `xhigh` when the underlying model supports it.

### Upgrade notes

- When an agent creates or updates a schedule through MCP with a relative `cwd`, it now resolves from that agent's working directory instead of the daemon's. Use an absolute path to keep a daemon-side target.
- Change requests whose head can't be verified as a live branch of the base repository, such as pull-ref heads on Gitea, Forgejo or Codeberg, no longer run workspace setup, scripts and teardown automatically.

### Included fork commits

- `b3fe47efc` (PR #33) merges the upstream v0.22.4 sync (`1ffdacc55`) and carries forward the fork's Automations and plugin result delivery.
- `88ffab2d2` fixes formatting and the schedule documentation links.

## 1.12.2

Carries upstream Paseo v0.22.1. See the upstream release notes in [CHANGELOG.md](CHANGELOG.md#0221---2026-12-19).

### Fixed

- Windows desktop builds now check the fork's releases for updates.

### Upgrade notes

- Versions 1.12.0 and 1.12.1 check the upstream repository, so they won't notify you about this update. Download the Windows installer for 1.12.2 from the fork's release page and install it manually once. Future updates will come from the fork.

## 1.12.1

Carries upstream Paseo v0.22.1. See the upstream release notes in [CHANGELOG.md](CHANGELOG.md#0221---2026-12-19).

### Added

- Added Claude Opus 5.6 and Sonnet 5.6 on Claude Code 2.1.354 and later. Opus 5.6 is now the default Claude model, and Opus 5.5 and Sonnet 5.5 are listed under legacy models.

## 1.12.0 - 2026-12-21

Carries upstream Paseo v0.22.1. The previous fork release, 1.11.0, was based on upstream v0.21.3. See the full upstream notes for v0.22.0 and v0.22.1 in [CHANGELOG.md](CHANGELOG.md#0221---2026-12-19).

### Added

- Start a workspace without choosing a repository. Find, pin, archive, or restore standalone workspaces under **No project** in the sidebar.
- Connect external MCP clients and cloud apps to Paseo using per-app tokens or OAuth sign-in approved from a connected device.
- Open Antigravity subagent chats from their parent sessions and see Antigravity task updates as todos.

### Improved

- Desktop and daemon startup are faster, workspace refreshes run fewer Git processes, and the mobile sidebar stays responsive during rapid swipes.
- Paseo checks for uncommitted changes, running agents, and plugin warnings before archiving a workspace or removing a project.
- Commit diff tabs remember which files you collapsed. Automation creation buttons use localized labels.

### Fixed

- Fixed blank Markdown flashes and jumps to older turns when switching to cached chats on iOS and Android.
- Fixed Antigravity disconnects that could interrupt every Antigravity agent when resuming a session with nested subagents or closing a subagent during discovery.
- Fixed the missing `zod-aot` type dependency when type-checking plugins against the v0.22.0 packages.

### Upgrade notes

- MCP integrations using `notifyOnFinish` on `create_agent` or `send_agent_prompt` should migrate to durable agent subscriptions. Use `subscribe_agent` to follow an existing agent or the `subscribe` and `detached` options when creating one.
- The local CLI and desktop app now use a private Unix socket or Windows named pipe. Clients connecting over localhost TCP to a password-protected daemon must supply its password.

### Included fork commits

- `ef27c13c5` (PR #30) merges the upstream v0.22.1 sync (`3a908f9ff`) and carries forward the fork’s Automations and plugin result delivery.
- `69e71269f` preserves collapsed files in commit diff tabs and updates automation and plugin delivery tests. `0ca944bc8` fixes automation labels and updates schedule and plugin validation tests.
- `3551ba48b` loads structured-output support only when the CLI needs it.

## 1.11.0 - 2026-12-16

Carries upstream Paseo v0.21.3. The previous fork release, 1.10.0, was based on upstream v0.19.3. See the full upstream notes for v0.20.0 through v0.21.3 in [CHANGELOG.md](CHANGELOG.md#0213---2026-12-13).

### Added

- Reopen the last closed tab with Cmd/Ctrl+Shift+T or use Undo after closing an agent tab. Switch between recent workspaces with the keyboard and restore archived workspaces directly from Command Center.
- Navigate long chats with a prompt outline on desktop and web. LaTeX now renders in chats, plans, file previews, and pull requests on desktop, web, and mobile.
- See when agents are waiting on subagents, background tasks, or pull request watches. Subagent rows show workspace, host, pull request, and CI status for work running elsewhere.
- Change the daemon password without restarting. Plugins can register keyboard shortcuts and embed live agent chats.

### Improved

- Redesigned the mobile and desktop sidebars, added usage summaries to the mobile sidebar, and made Command Center full-screen on phones.
- Reduced the Android download by about 37 MB, sped up app startup, and reduced bandwidth for remote sync and diffs through compression.
- Running turns stay expanded until they finish. Unchanged images are reused across tab switches and reloads.

### Fixed

- Fixed several Android crashes, including during rotation, theme changes, and backgrounding a large workspace.
- Agent-finished alerts now wait for pending subagents. A missing desktop image attachment no longer blocks the whole message, and large Codex-generated images no longer break turns or chat history.

### Upgrade notes

- Claude Code sessions configured with MCP servers require Claude Code 2.1.326 or later.
- Find archived workspaces and agents in Command Center. The global History page has been removed.

### Included fork commits

- `8fe3fbc4d` (PR #29) merges the v0.21.3 sync (`81a27aa39`), carrying forward the fork’s Automations and plugin delivery features.
- `e691844fd` fixes automation delivery labels and updates how project automation sources resolve the repository’s default branch. `a0a576ced` updates automation source tests to start the schedule service before exercising it.
- `cb23f6167`, `cd0cad834`, and `fe2066bff` update browser and plugin-panel tests for the upstream changes, including commit diffs and mobile usage polling. `1b08cf563` fixes Windows CI path handling, and `f62a4f44b` pins workflow actions to commit SHAs.

## 1.10.0 - 2026-12-07

Carries upstream Paseo v0.19.3. The previous fork release, 1.9.0, was based on upstream v0.18.1. See the full upstream notes for v0.18.2 through v0.19.3 in [CHANGELOG.md](CHANGELOG.md#0193---2026-12-06).

### Added

- Switch providers in an existing chat and keep the conversation. The host now stores chat history and queued messages, so the queue survives app reloads, device switches, and daemon restarts.
- Search across providers in the redesigned model picker, filter the Files tree by name, and open, download, or copy paths from file menus. Claude and Codex usage summaries refresh as turns finish.
- Use separate sign-ins in Paseo Desktop browser profiles, share a running workspace service through a public tunnel, and review connected clients and their access in Settings → Devices. The app asks for approval before running a plugin’s code on a host.

### Changed

- Agent messages and subagent finish notifications now steer active turns by default. They queue when the provider cannot steer mid-turn.
- Running agents use less CPU and GPU. Long replies stream more smoothly, mobile opens the last workspace sooner, and the CLI starts faster.

### Fixed

- Agents waiting on each other no longer wake each other repeatedly with finish notifications. Queued messages survive transient dispatch failures, and parents receive the follow-up completion notice when Claude runs a queued steer as a separate turn.
- Codex and OpenCode v2 skills load when selected inline, with attachments, or during an active turn. Desktop image attachments survive window and tab switches and queued follow-up sends.

### Upgrade notes

- The CLI and daemon require Node.js 22.16.0 or later. Relay connections require protected end-to-end encryption by default, which requires app version 0.13.0 or later.
- Workspace services now open at `localhost:<port>`. Update any bookmarks that use the former `*.localhost` service URLs.

### Included fork commits

- `c84e25d11` (PR #28) merges the v0.19.3 sync. Its follow-up `b43552b4f` restores the `paseo automation` alias after the CLI startup changes and keeps checkout and automation operations available through both client protocol codecs and the lightweight CLI client.
- `bb7c24c17` (PR #27) includes test follow-ups for skipped delivery when a schedule is deleted mid-run, delayed terminal cleanup on restart, plugin approval before viewing a commit diff, and the current Automation empty-state labels.

## 1.9.0 - 2026-12-01

Carries upstream v0.18.1. The previous fork release, 1.8.0, was based on upstream v0.16.2. See [CHANGELOG.md](CHANGELOG.md#0181---2026-11-27) for the full upstream notes.

### Added

- Open a remote workspace’s `localhost` server directly in a Paseo Desktop browser tab. Start workspaces from existing worktrees, or select several workspaces in the sidebar and archive them together.
- Choose which agent, terminal, and plugin events send notifications on each device.
- Save a system prompt for new agents started from a profile. Set host-wide instructions for generated workspace titles, branch names, commit messages, and pull requests.
- View turn and session statistics for supported providers. Usage now shows Claude extra-usage spending and Codex individual spending limits with reset times.
- Ask agents to watch pull and merge requests for checks, reviews, and comments. Messages from other agents queue by default, with options to steer or interrupt a running turn.

### Fixed

- Android agent notifications arrive promptly during Doze. Command Center results stay stable while you type, and composer slash and `@` autocomplete recover after closing a web overlay.
- GitLab merge request checks and pipeline details load when the pipeline runs in a fork. Messages to a busy Pi agent queue during turns it started itself, and idle ACP sessions reopen on the next message after their process exits.

### Included fork commits

- `89b0725d6` (PR #26) merges the upstream sync. It adopts upstream’s finish notifications for delegated agents ([#10864](https://github.com/getpaseo/paseo/pull/10864)). Once a child is being followed, the parent receives one final reply after the child’s pending work settles. Follow-up is capped at 24 hours, and the fork’s former 50-turn cap is removed.

## 1.8.0 - 2026-11-23

Carries upstream v0.16.2, up from the previous fork release 1.7.0, whose upstream base was v0.15.4.

### Added

- See and stop background tasks above the composer for Claude Code, Codex and OpenCode v2.
- Browse, install and update plugins in the built-in gallery; plugins can provide sidebar views, composer controls and live panel subscriptions.
- Command Center has Workspaces, Files and Actions tabs, with archived workspaces and agent titles included in search.

### Improved

- Changes shows its file tree before diff contents finish loading, and large diffs load in batches.
- Expanding mobile chat turns and tool groups keeps your reading position; returning to an unchanged chat avoids an extra update message.

### Fixed

- Archiving a detached worktree preserves its commits, and archive Undo restores the workspace during the six-second toast.
- Desktop updates no longer leave an older daemon running when an earlier Desktop session started it.
- Collapsed turns keep the finished reply when Claude later answers a background notification, and finish notifications after a daemon restart no longer join separate replies.

### Included fork commits

- Synced upstream through PR #25 (`408c96a9e`); channel delivery, scheduled tasks, automations, app forms, `paseo workspace label` and restored session usage are retained.
- Adapted registry and storage calls from `list()` to `listAll()` and updated provider-control tests without dropping their scenarios; restored-usage tests now check the stored token counts.
- Removed the obsolete macOS signing backport, restored plugin delivery documentation and dropped a comment-only patch in `4704dc7`; the fork delta is 216 files / 18086 changed lines against a budget of 216 / 18100.

### Notes

- Update both host and app to use the new background-task and plugin features.
- Plugins reading the removed `agent.turn.after.timeline` field must fetch the timeline tail with `timeline.refetch({ direction: "tail", limit: 1, wholeTurns: true })` and filter by `event.turnId`.
- The repaired upstream desktop signing workflow has not been exercised on a macOS runner; app forms and the full background-workspace flow have not had a manual device check for this sync.

## 1.7.0 - 2026-11-16

Carries upstream v0.15.4, up from the previous fork release 1.6.2, whose upstream base was v0.15.3.

### Added

- Claude Fable 5.2 and Mythos 5.2 are available, with medium default effort. Both require Claude Code 2.1.321 or newer; Mythos 5.2 appears when Claude Code advertises access.

### Included fork commits

- `8cdb9670a` — synced the fork with upstream v0.15.4.

## 1.6.2 - 2026-11-12

Same upstream base as 1.6.1 (v0.15.3).

### Added

- Schedules are now Automations in the app and the CLI (`paseo automation` is an alias of `paseo schedule`). An automation can have several triggers: a clock (cron) and any number of event triggers registered by plugins, with optional match conditions and a per-automation hourly run limit (default 20, over the limit it pauses).
- An automation can run a plugin-registered action instead of starting an AI session. Plugins register actions and event sources with `registerAction` and `registerTriggerSource`; there is no generic run-command action. `paseo automation actions` lists them.
- Project sources: a repository's committed `paseo.json` can define automations. They are off by default; `paseo automation source ls|scan|show|enable|disable` (and the Project sources page in the app) review them. Enabling needs a direct local connection and the definition's fingerprint, and a changed definition pauses until it is approved again.
- The automation form edits triggers, plugin action parameters (generated from the action's JSON Schema) and shows plugin validation errors per field. The prompt box grows with its content on desktop.
- Translations for the new text in all nine app languages.

### Changed

- Clients that do not advertise the `automations` capability do not see action or event-only automations; older daemons simply hide the new form sections.

### Notes

- Before returning to a daemon without automation support, back up your schedules: older daemons skip files that use actions or no clock, and can drop event trigger fields when they rewrite other schedules. See `localdocs/releases.md`, "Automation downgrade".

## 1.6.1 - 2026-11-10

Same upstream base as 1.6.0 (v0.15.3).

### Added

- `paseo workspace label <workspace-id> <name> [--color <color>] [--remove]` assigns or removes a workspace label from the CLI, and `paseo workspace ls --json` lists each workspace's labels.

## 1.6.0 - 2026-11-10

Carries upstream v0.15.3; see the upstream [CHANGELOG](https://github.com/getpaseo/paseo/blob/v0.15.3/CHANGELOG.md).

### Added

- Codex sessions show cumulative tokens and estimated cost using public API prices, with provider pricing overrides. Historical sessions without a baseline show an unknown cost.
- Orchestration and affairs panels count cumulative cost snapshots without double-counting.
- Claude Fable 5.2.

## 1.5.2 - 2026-11-04

Carries upstream v0.14.0-beta.2, the same base as 1.5.1.

### Added

- Plugin panels can open a file in the workspace's file tab with `navigation.openFile({ path, workspaceId, line? })`, including files outside the workspace folder. Plugins check that it exists before calling it. Requested upstream in getpaseo/paseo discussion #7585.

## 1.5.1 - 2026-10-31

Carries upstream v0.14.0-beta.2, the same base as 1.5.0.

### Added

- `paseo send --output-schema <file|json>` asks an existing agent for JSON and prints only that, the way `paseo run --output-schema` does for a new agent. A reply that does not match the schema is sent back to the same agent. The reply must be written after the message was sent, so a turn that writes no text fails instead of returning an older answer. It cannot be combined with `--no-wait`.
- `--max-retries <n>` on `paseo send` and `paseo run` sets how many times a mismatching reply is sent back (default 2; `0` fails on the first mismatch). `paseo send --wait-timeout <duration>` replaces the fixed 10 minute wait.
- Proposed upstream in getpaseo/paseo#8334.

### Changed

- When `--output-schema` fails, `error.details` now holds both `validationErrors` and `lastResponse`. For `paseo run` it used to be a string with one of them.

## 1.5.0 - 2026-10-29

Carries upstream v0.14.0-beta.2, up from v0.12.0. This is an upstream beta. The full upstream notes are in
[CHANGELOG.md](CHANGELOG.md) under 0.13.0 through 0.14.0-beta.2.

### Before upgrading

- Back up `~/.paseo/config.json`. Going back to 1.4.x needs the old file, because the beta rewrites speech and idle-cleanup settings.
- Voice mode is now off by default; turn it on in Voice settings. OpenAI speech keys stored only under `providers.openai` move to Voice settings.
- `agent.turn_ended` hooks now get an empty `timeline` (since upstream 0.13). A plugin that reads the agent's answer from it must fetch the tail with `timeline.refetch` instead.
- A relay connection now needs the daemon password when the daemon has one. Re-add relay hosts saved without it.
- An agent idle for an hour has its runtime released. The conversation is kept and resumes on the next prompt. Turn this off per host in Settings.

### Fixed

- A parent agent now gets the real result when a child ends its turn while it still has work going on: a background command, a Monitor, a background agent, or an agent it delegated to. Before, the parent got one `finished` with the child's "waiting" text and never heard the real answer. Now:
  - The parent first gets a notice that says the turn ended with work still pending and that this is not the final reply.
  - When the child has really stopped, the parent gets the final reply, and the subscription ends.
  - The daemon decides whether the child has stopped from the provider's own report (`canStopRuntime`), the child's own pending delegations, and its queued messages. No model guesses.
  - A child that is never seen to stop is followed for at most 24 hours or 50 turns.
  - Providers that cannot report their background work, and children on other hosts, get one notification as before.
  - Proposed upstream in getpaseo/paseo#6346.

### From upstream

- Connected hosts: agents can create, prompt and watch agents on other machines (`paseo host add`).
- Plugins can give tools to specific agents, add MCP servers when a session opens, open files in their own file panels, and translate their UI.
- Completed turns can be collapsed into summaries. Local speech models, including SenseVoice and Whisper for Chinese dictation, can be downloaded from Voice settings.
- After a daemon restart, finish notifications are restored, and agents no longer show as running.
- Opening or importing large Claude histories no longer stalls the daemon. The daemon also stalls less during plugin builds, large diffs and workspace refreshes.

## 1.4.2 - 2026-10-23

Carries upstream v0.12.0, the same base as 1.4.1.

### Added

- A plugin screen can open another plugin's screen without reloading the app, with `navigation.openPluginScreen(pluginId, screenId, params?)`. It works on desktop, web, and phones. If the plugin is not enabled or has no such screen, it throws and a toast says so. Check `typeof navigation?.openPluginScreen === "function"` before using it; older hosts do not have it.

## 1.4.1 - 2026-10-22

Carries upstream v0.12.0, the same base as 1.4.0.

### Added

- Plugins can send a message through any channel another plugin registered, with `server.deliver()` and `server.listChannels()`. Channels receive `source: { kind: "plugin", pluginId, title }`; a channel plugin should use `title` as the heading and treat a source kind it does not know the same way.

## 1.4.0 - 2026-10-20

Carries upstream v0.12.0, up from v0.11.1. The full upstream notes are in
[CHANGELOG.md](CHANGELOG.md) under 0.11.2 through 0.12.0.

### Before upgrading

- `paseo run --background` is deprecated in favor of `--no-wait`.
- `paseo permit allow` and `deny` exit non-zero when the daemon does not confirm within 15 seconds.

### Added

- Background workspaces, hidden from the sidebar unless Show background is on. The schedule form's Workspace picker leaves them out.
- A Send feedback button in the diff pane, so review comments reach an agent without opening its chat.
- A fullscreen composer on phones, and messages one agent sends another carry the sender's name.
- `paseo usage` shows account quotas, balances, and reset times from the CLI.

### Changed

- Messages one agent sends another through the CLI or MCP steer its running turn instead of interrupting it.
- Replies on iOS and Android use a new Markdown renderer: selection crosses paragraphs, code blocks have a copy button, and wide tables scroll sideways.
- Phone layouts use a floating header, with New agent and New terminal in the tab switcher.
- Command Center ranks workspaces and agents by match and then recency.

### Fixed

- Plugin hosts, the CLI, and the desktop app growing to about 1 GB of memory after 30 to 75 minutes.
- A schedule never running again after one of its runs could not be recorded, and schedules sharing a cron minute running a slot twice.
- Parent agents missing the finish notification when a child finished its first turn very quickly.
- Changes showing wrong or empty diffs for renamed files, custom Git diff settings, and unusual filenames.
- A schedule whose workspace was removed staying Active, with the edit form stuck on "Loading...", when its host has no projects left.

## 1.3.2 - 2026-10-16

Carries upstream v0.11.1, the same base as 1.3.1.

### Added

- A schedule can run in one workspace you choose instead of creating a new workspace for every run. Pick it in the schedule form's Workspace field, or pass `--workspace <id>` to `paseo schedule create` and `paseo schedule update`. Each run starts a fresh agent in that workspace, and the workspace is never archived by the schedule; Archive on finish archives only that run's agent. Open the workspace from the schedule row's menu. This is also proposed upstream (getpaseo/paseo Discussion #4729).

## 1.3.1 - 2026-10-14

Carries upstream v0.11.1, the same base as 1.3.0.

### Added

- Each release now includes the CLI packages for running the daemon on a server without the desktop app. Install one with `fork-tools/install-headless.sh fork-v1.3.1`, and roll back by running it again with an older tag. The daemon and `paseo --version` report the fork version, not upstream's.

## 1.3.0 - 2026-10-08

Carries upstream v0.11.1, up from v0.10.2. The full upstream notes are in
[CHANGELOG.md](CHANGELOG.md) under 0.10.3 through 0.11.1.

### Added

- Usage, opened from the sidebar footer, shows each subscription account's quota windows, with an opt-in summary of the windows you pin.
- Muse Code and Antigravity are available as providers.
- Claude Haiku 5.5 is available with Claude Code 2.1.293 or newer.
- A Content width setting limits the width of chat and Markdown files on wide screens, and Vue files are syntax highlighted.
- Plugins can add screens and sidebar header or footer items, usage sources, and run CLIs through `spawnProcess()` and `execCommand()`.

### Changed

- `paseo plugin add owner/slug` installs from the plugin registry. Use `github:owner/repo` to install straight from GitHub and `./path` for a local directory.
- Codex Fast is now a Speed menu listing the speeds each model offers, and Explorer tabs work like workspace tabs.
- Relative timestamps in agent, schedule, and Import session rows keep advancing while on screen.

### Fixed

- Claude tool calls that run longer than 30 seconds showing up as subagents, and subagents that finish while the app is disconnected staying "working".
- Claude agent history showing "No activity to display" after a daemon restart when its transcript is in another project folder.
- Rewinding a legacy Codex chat failing with `unknown variant thread/rollback` on Codex 0.156 and newer.

## 1.2.0 - 2026-09-30

Carries upstream v0.10.2, up from v0.9.1. The full upstream notes are in
[CHANGELOG.md](CHANGELOG.md) under 0.9.2 through 0.10.2.

### Added

- OpenCode v2 sessions work in Paseo; the installed OpenCode version selects the matching integration automatically.
- Pi task, subagent, and question extensions appear in the chat and Subagents track.
- Claude Sonnet 5.5 is available with Claude Code 2.1.284 or newer. Claude sessions can also pass structured launch arguments, such as `--chrome`.
- Add host and pairing flows accept a password for protected daemons, including remote connections.

### Improved

- Settings are organized into General, Sidebar, Chat, Terminal, Browser, and Open location pages.
- Add Project searches large directories faster, and the daemon spends less time polling repositories its watcher cannot observe.

### Fixed

- OpenCode v2 long turns, question answers, edit diffs, and context usage display.
- Daemon memory growth after clients disconnect, and watcher stalls caused by ignored directories.
- Workspaces on unavailable disks or network shares disappearing, and archived agent logs failing after their worktree is removed.
- Codex rewind dropping a custom provider and Paseo tools, and Default or Read-only mode sending approval requests to Auto-review.

## 1.1.2 - 2026-09-24

Carries upstream v0.9.1, the same base as 1.1.1.

### Added

- Schedules can deliver each run's result through a channel that a plugin registers, such as a chat service. Pick the destination by name under "Deliver results" in the schedule form, or pass `--deliver channel:to` to `paseo schedule create` and `update`. Failed runs are delivered too, with the error, so the recipient knows it did not work. Every run records whether delivery succeeded, and the schedule row shows where results go and how the last delivery went.
- Plugins register outbound channels with `server.registerChannel`, and can list their destinations so people choose them by name. `paseo schedule channels` shows what the connected daemon offers.

## 1.1.1 - 2026-09-23

Carries upstream v0.9.1, the same base as 1.1.0.

### Added

- Plugin server entries receive the Paseo API as `server.paseo`. Before this, a plugin could create or message agents only from inside a hook or an RPC handler. Now it can also do so when its own work starts, such as a message arriving from a chat service or a timer firing. Hooks and handlers still receive the API as `context.paseo`.

## 1.1.0 - 2026-09-23

Carries upstream v0.9.1, up from v0.9.0-beta.2. That is two upstream releases
at once and a big one — the full list is in [CHANGELOG.md](CHANGELOG.md) under
0.9.0 and 0.9.1.

### Added

- Cmd/Ctrl+F Find in file panes (with replace in editable files), in terminal scrollback, and in chat. Chat search reaches messages outside the loaded history window.
- Opus 5.5 in the Claude catalog as the default model, with a 1M context window and Fast Mode. Needs Claude Code 2.1.280 or newer.
- Plugins install from npm, and `paseo plugin update` shows the current and proposed revision before you approve it.
- The Pull request tab opens by itself, once per workspace, when a PR is detected.

### Improved

- Cold diff generation on a 213-file workspace: 11.45s to 2.65s.
- Desktop main-process memory after loading daemon management: 290.5 MiB to 152.1 MiB.
- Time to first voice audio on a three-sentence reply: 4.80s to 0.95s.

### Fixed

- The daemon exhausting its heap in long conversations with cumulative tool output.
- A crash loop after closing the last content tab in a workspace.
- Plugin build commands failing with `spawn npm ENOENT` on Windows.
- The sidebar keeping only recently changed conversations after the app reconnects to a daemon.

## 1.0.3 - 2026-09-22

Carries upstream v0.9.0-beta.2.

### Fixed

- What's New listed upstream's releases. It reads this file now. Upstream's notes are still in the repo, and every entry here names the upstream release it carries.

## 1.0.2 - 2026-09-22

Carries upstream v0.9.0-beta.2.

### Fixed

- The About screen and the daemon both reported 0.9.0-beta.2 on a 1.0.x install. Every workspace is stamped at build time now, not just the desktop package.

## 1.0.0 - 2026-09-22

Carries upstream v0.9.0-beta.2.

The first PaseoFork build. Same application as upstream, published from this
fork so that updates, and eventually fork-only features, come from here.

### Install notes

- The installer offers `AppData/Local/Programs/Paseo` by default, which is where the official app installs. **Change the folder** if you want to keep both.
- Windows builds are unsigned, so SmartScreen warns on first run. Upstream signs macOS only; a Windows certificate needs a hardware key.
