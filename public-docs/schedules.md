---
title: Schedules & heartbeats
description: Run new agent sessions on a cron schedule or wake an existing agent session with a heartbeat.
nav: Schedules & heartbeats
order: 14
category: Features
---

# Schedules & heartbeats

A **schedule** starts a new agent session on a cron cadence: at a set time, run a saved prompt in a project or directory with saved agent settings. A **heartbeat** sends a recurring prompt back into one existing agent session so it can check progress and continue the same conversation.

Schedules can also use [plugin actions and event triggers](#plugin-automations). For hosted triggers such as GitHub comments, Linear issues, Slack or Discord mentions, or webhooks, use [Paseo Hub](/docs/hub).

## Schedules vs heartbeats

Both share the same cron engine, with different scopes and controls:

- **Schedules** support full lifecycle controls across the app, chat, CLI, and MCP: inspect, pause, resume, run once, update, and delete.
- **Heartbeats** stay intentionally narrow so a running job cannot silently change into a different task or target another agent. Over MCP you can only create or delete a heartbeat (to change one, delete it and create a new one). From the CLI you can also update its cron cadence and time zone, while its target session and prompt stay fixed.

## Common uses

- **Daily triage:** start a fresh agent session every weekday morning to scan issues, PRs, and failing checks.
- **Maintenance sweeps:** refresh dependencies, audit documentation, or clean stale branches on a recurring schedule.
- **Build babysitting:** keep one agent session checking CI, EAS, Docker, or release builds until they pass.
- **Self-waking heartbeats:** have a running agent wake itself periodically to verify state and continue long-running work.

## Create and manage from the app or chat

In the app, open **Automations** to create and manage schedules with a project, isolation choice, agent settings, cron cadence, and prompt. Heartbeats for a running agent session appear in the heartbeats pill above its composer.

On hosts with automation support, the form can run a [plugin action](/docs/reference/plugins#automation-actions-and-events) using parameters defined by the plugin. Add event triggers with `key=value` matches, turn off the clock for event-only runs, or set how many event runs per hour the automation allows before pausing. The default is 20. **Project sources** lists automations defined in project `paseo.json` files. [Approval](#project-sources) requires a direct connection to the host.

In **Deliver results**, pick a destination offered by a plugin. Paseo sends the result of each run, including failures. The list shows the destination and whether the last result reached it. See [Deliver results](#deliver-results) for the CLI commands.

You can also ask any agent with Paseo tools enabled to manage schedules and heartbeats in chat through [`create_schedule`](/docs/reference/mcp#create_schedule) and [`create_heartbeat`](/docs/reference/mcp#create_heartbeat):

- "Every weekday at 9am, triage new GitHub issues and PRs and summarize what needs attention."
- "Check the release build every 5 minutes until it passes, and fix the cause if it fails."
- "Keep working on this refactor. Wake yourself every 20 minutes and continue where you left off."

The agent chooses the cadence, settings, and prompt from your request and reports back. You can also ask it to pause, run once, update, or delete an existing schedule.

## Run in one workspace

By default a new-agent schedule creates a workspace for each run. Select an existing [workspace](/docs/workspaces) to start each run's agent there and keep the results together.

In the app, choose the project, then pick a workspace in the **Workspace** field. **New workspace each run** is the default. [Pass `--workspace` in the CLI](#run-in-a-workspace) or `workspaceId` over MCP.

To get an empty workspace for a schedule, create one without starting an agent: choose **New workspace** in the app, leave the message empty, and create it, or run `paseo workspace create`. Rename it in the sidebar so you can tell it apart in the Workspace field.

A schedule that runs in a workspace behaves differently from one that creates its own:

- It uses the workspace's directory as it is, so worktree isolation doesn't apply.
- **Archive on finish** archives only the run's agent; the workspace stays. The app turns it off by default for these schedules; schedules created from the CLI or over MCP archive each run. An archived agent isn't open as a tab, but you can find it in **History**, open it, and unarchive it.
- Pick a regular workspace, not a background one. History doesn't list agents in background workspaces, so archived runs would be hard to find.
- If the workspace is archived or removed, the schedule shows **Target gone**. Before the next run comes due, choose another workspace in the schedule's form. For an archived workspace you can also restore it: open one of the schedule's earlier runs from **History** and choose **Restore** (**Unarchive** for a workspace that is the project directory itself). Either way the schedule returns to **Active**. A run that comes due while the workspace is still gone ends the schedule, and editing can't bring an ended schedule back, so create it again.

## Create and manage from the CLI

Use [`paseo schedule`](/docs/reference/cli#paseo-schedule) on headless machines and in scripts.

Watch a release build every 5 minutes, stopping after 24 runs:

```bash
paseo schedule create \
  --every 5m \
  --name build-watch \
  --provider claude/opus-4.7 \
  --cwd ~/dev/my-app \
  --max-runs 24 \
  "Check the release build. If it failed, inspect logs, fix the cause, and rerun."
```

Run weekday morning triage at 9:00 AM in New York across daylight saving time changes:

```bash
paseo schedule create \
  --cron "0 9 * * 1-5" \
  --timezone America/New_York \
  --name morning-triage \
  --provider codex/gpt-5.5 \
  --cwd ~/dev/my-app \
  "Review overnight CI failures and summarize anything urgent."
```

Inspect and control existing schedules:

```bash
paseo schedule ls
paseo schedule inspect <id>
paseo schedule logs <id>
paseo schedule pause <id>
paseo schedule resume <id>
paseo schedule run-once <id>
paseo schedule update <id> --every 10m --max-runs 6
paseo schedule delete <id>
```

Inside a running Paseo agent session, manage a heartbeat for that same conversation with [`paseo heartbeat`](/docs/reference/cli#paseo-heartbeat):

```bash
paseo heartbeat create \
  --cron "*/20 * * * *" \
  --name heartbeat \
  "Check the current task state and continue with the next useful step."

paseo heartbeat update <id> --cron "*/10 * * * *"
paseo heartbeat delete <id>
```

Heartbeat CLI commands require `PASEO_AGENT_ID`, which Paseo sets automatically inside agent sessions, and require a raw `--cron` expression.

When targeting a remote daemon, prefix commands with `paseo --host <target> schedule ...`. For a new-agent schedule, pass the remote directory with `--cwd` or select an existing remote workspace with `--workspace`.

### Run in a workspace

`--workspace <id>` runs every execution in a workspace you already have instead of creating one per run. The schedule uses the workspace's directory, so leave out `--cwd`; with `--host`, `--workspace` replaces it.

```bash
paseo workspace create --isolation local --path ~/dev/my-app --title "Weekly report"
paseo workspace ls
paseo schedule create \
  --cron "0 9 * * 1" \
  --name weekly-report \
  --provider codex/gpt-5.5 \
  --workspace <workspace-id> \
  "Write the weekly report and leave it in docs/reports."
```

`paseo schedule ls` shows the workspace in its own column. To change it later:

```bash
paseo schedule update <id> --workspace <other-workspace-id>
paseo schedule update <id> --no-workspace
```

`--no-workspace` goes back to a new workspace per run and keeps the schedule's current working directory, which is the old workspace's directory. Add `--cwd` to change it in the same command.

Use a regular workspace, not a background one, and see [Run in one workspace](#run-in-one-workspace) for how archiving and a missing workspace behave. The host must support it; otherwise the command fails and asks you to update the host.

### Deliver results

A plugin can register an [outbound channel](/docs/reference/plugins#outbound-channels), such as a chat integration. Point a schedule at it with `--deliver <channel:to>` and each run's result is posted there, failures included:

```bash
paseo schedule create --cron "0 9 * * 1-5" --name standup \
  --deliver chat:general \
  "Summarize yesterday's merged PRs."
paseo schedule update <id> --deliver chat:releases
paseo schedule update <id> --no-deliver
```

The text before the first `:` is the channel ID; the rest is an address only that channel interprets. `paseo schedule channels` lists the channels running plugins offer and, for each, the destinations it names, with the `to` to pass:

```bash
paseo schedule channels
# CHANNEL  LABEL      DESTINATION  TO
# chat     Team chat  General      general
# chat     Team chat  Releases     releases
```

A channel that could not list its destinations shows `(unavailable: <error>)`. The channel is not checked when you create the schedule. `schedule inspect` shows the target and `schedule logs` shows each run's delivery status. A failed delivery is recorded on the run and does not change the run's own status; Paseo does not retry it.

### Plugin automations

`paseo automation` aliases the same command tree as `paseo schedule`. A host must
advertise `features.automations` for these new flags; an older host is rejected.
The app edits these too, except triggers of an unknown type and project-source automations, which it shows read-only.

```bash
paseo automation actions --json
paseo automation triggers --json
paseo automation create --name "Echo an event" --on demo:ping,sender=alice \
  --action demo.echo --param text=hi --timeout 5m --deliver demo-results:example \
  "Echo the event."
paseo automation update <id> --on demo:ping --param text=updated
paseo automation update <id> --clear-on --no-clock
paseo automation run-once <id> --event-json '{"id":"test","event":"ping","data":{"text":"hello"}}'
paseo automation logs <id>
```

Repeat `--on source:event[,k=v...]` for several event triggers; `--every` or
`--cron` adds one clock trigger. Without a clock, `--on` creates `cadence:none`.
Update replaces the entire event list; `--clear-on` clears it, `--no-clock` removes
the clock. Manual execution still works with no triggers.

`--action` conflicts with agent target options (provider, mode, thinking, workspace,
cwd). Repeat `--param k=v`, or use `--params-json` for nested objects; param flags
override keys from the JSON object. Unquoted numbers and booleans keep their types.
Parameter flags replace the entire parameter object. Updating only `--timeout`
preserves the other action fields. The timeout is limited to 60 minutes.
Actions, triggers and parameter schemas are discoverable through the commands above.
Lists and inspection show triggers and actions; logs identify the trigger and how
many pending events were coalesced. Manual event tests bypass deduplication.

Event runs count toward run limits and respect expiry. The next clock tick stays
the same after event and manual runs. Only clock and event runs can complete the schedule.
Check `PauseReason` in `schedule inspect` for rate-limit pauses and run
`schedule resume` after addressing the cause. See [the event contract](/docs/reference/plugins#automation-actions-and-events)
for replay, coalescing, causal loop prevention and ingress limits.

Older clients hide action targets and records without a clock; they receive legacy
projections of the remaining records. Back up state before downgrading the daemon:
an older daemon skips action/no-clock files, but can erase event triggers when it
rewrites otherwise compatible records.

### Project sources

Define an `automations` object in project `paseo.json`. Keys match `[a-z][a-z0-9-]*`.
Each definition contains `prompt`, `target` (`action` or `new-agent`), and `triggers`
(events and at most one `every` or `cron` clock). For `new-agent` targets, only
`title` goes into the repository config. Set the provider and model locally.
The repository delivery config declares only `channel`. Set the recipient for
that channel locally. For Git projects, Paseo reads the committed file from the
local refs for the default branch. It scans on startup, every ten minutes, and on demand.

Use `paseo automation source scan` to discover definitions, `source ls` to list
them, and `source show <id>` to review the current and approved versions, local
overrides, and fingerprint. Set overrides with `source set <id> --deliver chat:me`,
`--provider <provider/model>`, or `--param key=value`. Parameters merge shallowly.
Approve the reviewed definition with `source enable <id> --fingerprint <sha256>`.
Both `set` and `enable` require a direct human connection and `daemon.manage`.
Setting overrides preserves paused state. Other source operations require
`automation.manage`. The host must advertise `features.automationSources`.

Changed definitions pause until reapproved. Missing action or event plugins appear
in the `ERROR` column and block approval. Use `source disable <id>` to pause a
source schedule and `source forget <id>` to delete its local record and generated
schedule. Removed definitions become orphaned and retain their history. Manage
these schedules through `source` commands.

## Cadence and time zones

Cron is the canonical cadence format (`--cron "<5-field expr>"`). For new-agent schedules, `--every <duration>` accepts common presets such as `5m` or `1h` and compiles them to cron rather than storing a rolling interval anchored to creation time.

Schedules default to UTC. Pass `--timezone <IANA>` (for example `America/New_York`) to evaluate cron fields in a local wall-clock time zone. Paseo stores `nextRunAt` as a UTC instant computed from that time zone so recurring runs stay at the same local time across daylight saving time transitions.

Schedules wait for the next matching cron tick by default. Pass `--run-now` on creation to start one immediate run.

## Keep run workspaces {#keep-run-workspaces}

A new-agent schedule creates a workspace for each run by default. When **Archive on finish** is enabled, Paseo archives that workspace and its agent session at the end of the run. Paseo removes its managed worktree once the last active workspace there is archived. For schedules bound to an existing workspace, see [Run in one workspace](#run-in-one-workspace).

To keep run workspaces active until you archive them yourself, turn off **Archive on finish**:

- **In the app:** open the schedule in **Automations**, turn off **Archive on finish**, and save.
- **In the CLI:** pass `--no-archive-on-finish` to `paseo schedule create` or `paseo schedule update`.
- **Over MCP:** pass `archiveOnFinish: false` to [`create_schedule`](/docs/reference/mcp#create_schedule) or `update_schedule`.

Runs that fail before creating an agent session are still cleaned up. With **Project directory** isolation, archiving the workspace leaves the project directory untouched.

The persisted field is `target.config.archiveOnFinish` (boolean, defaults to `true`). Heartbeats reuse an existing session and do not have this option.
