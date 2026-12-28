---
title: 定时任务与 heartbeat
description: 按 cron 定时任务启动新的 Agent 会话，或通过 heartbeat 定期唤醒已有的 Agent 会话。
nav: 定时任务与 heartbeat
---

# 定时任务与 heartbeat {#schedules-and-heartbeats}

**定时任务**按 cron 节奏启动新的 Agent 会话：在指定时间，于指定项目或目录中，使用保存的 Agent 设置运行一段提示词。**heartbeat** 则定期向一个已有的 Agent 会话发送提示词，让它检查进展并继续同一段对话。

定时任务也支持[插件动作与事件触发](#plugin-automations)。要使用托管触发器（例如 GitHub 评论、Linear issue、Slack 或 Discord 提及，或 webhook），请参见 [Paseo Hub](/docs/hub)。

## 定时任务与 heartbeat 的区别 {#schedules-vs-heartbeats}

两者共用同一个 cron 引擎，但作用范围和控制方式不同：

- **定时任务**在应用、聊天、CLI 和 MCP 中都支持完整的生命周期控制：查看、暂停、恢复、立即运行一次、更新和删除。
- **heartbeat** 刻意保持更窄的控制面，避免运行中的任务在不知情的情况下变成另一项工作或指向其他 Agent。通过 MCP 只能创建或删除 heartbeat（如需修改，请先删除再创建新的）。通过 CLI 还可以更新它的 cron 周期和时区，而目标会话和提示词保持固定。

## 常见用途 {#common-uses}

- **每日分拣**：每个工作日早上启动一个全新的 Agent 会话，扫描 issue、PR 和失败的检查项。
- **维护巡检**：按周期更新依赖、审核文档或清理过期分支。
- **盯构建**：让一个 Agent 会话持续检查 CI、EAS、Docker 或发布构建，直到通过。
- **自我唤醒 heartbeat**：让正在运行的 Agent 定期唤醒自己，确认当前状态并推进耗时较长的工作。

## 在应用或聊天中创建与管理 {#create-and-manage-from-the-app-or-chat}

在应用中打开 **自动化** 视图，即可配置项目、隔离方式、Agent 设置、cron 周期和提示词，并统一管理定时任务。运行中 Agent 会话的 heartbeat 会显示在 Composer 上方的心跳胶囊中。

主机支持自动化时，可以选择启动 AI 会话或运行[插件动作](/docs/reference/plugins#automation-actions-and-events)。动作参数表单按插件的 schema 生成。事件触发支持 `key=value` 匹配条件。仅靠事件触发时可以关闭时钟。事件运行默认每小时最多 20 次，超过上限会暂停自动化。**项目来源** 列出项目 `paseo.json` 中定义的自动化，[批准启用](#project-sources)需要直连主机。

定时任务可以把每次运行的结果（包括失败的运行）投递到插件注册的出站渠道，例如团队聊天。在 **Deliver results** 字段按名称选择目的地。任务列表会显示投递目的地及最近一次投递的状态。CLI 命令见[投递结果](#deliver-results)。

你也可以在任意已启用 Paseo 工具的聊天中直接向 Agent 提出需求，让它通过 [`create_schedule`](/docs/reference/mcp#create_schedule) 和 [`create_heartbeat`](/docs/reference/mcp#create_heartbeat) 管理定时任务与 heartbeat：

- “每个工作日早上 9 点，分拣新的 GitHub issue 和 PR，并总结需要关注的事项。”
- “每隔 5 分钟检查一次发布构建直到通过；如果失败，排查原因并修复。”
- “继续完成这项重构。每隔 20 分钟唤醒自己一次，接着上次的进度推进。”

Agent 会根据你的描述确定周期、设置和提示词，创建完成后向你汇报。你也可以让它暂停、立即运行一次、更新或删除已有的定时任务。

## 在一个工作区中运行 {#run-in-one-workspace}

默认情况下，每次运行都会创建自己的工作区。你也可以选择在已有的[工作区](/docs/workspaces)中运行，让每次运行都在同一个地方启动新的 Agent。

在应用中先选择项目，再从 **Workspace** 字段选择工作区，默认值为 **New workspace each run**。在 CLI 中[传入 `--workspace`](#run-in-a-workspace)，通过 MCP 则传入 `workspaceId`。

要准备一个空工作区，可以在应用中选择 **新建 workspace**，将消息留空后创建，也可以运行 `paseo workspace create`。在侧边栏给工作区改名，方便在任务表单中找到它。

- 定时任务直接使用所选工作区的目录，worktree 隔离不适用。
- **运行结束后归档** 只归档该次运行的 Agent。应用默认关闭此选项，CLI 和 MCP 默认开启。请选用普通工作区，以便在 **History** 中找到已归档的 Agent 并取消归档。History 不会列出后台工作区中的 Agent。
- 工作区被归档或删除时，任务会显示 **Target gone**。在下次运行前，在表单中选择其他工作区，或从 **History** 中打开该任务较早的一次运行，选择 **Restore** 恢复原工作区。如果工作区就是项目目录，选择 **Unarchive**。任务会恢复到 **Active**。如果下次运行到期时目标仍不可用，任务将结束，需要重新创建。

## 通过 CLI 创建与管理 {#create-and-manage-from-the-cli}

在无界面的服务器或脚本中，可以使用 [`paseo schedule`](/docs/reference/cli#paseo-schedule)。

每 5 分钟检查一次发布构建，最多运行 24 次：

```bash
paseo schedule create \
  --every 5m \
  --name build-watch \
  --provider claude/opus-4.7 \
  --cwd ~/dev/my-app \
  --max-runs 24 \
  "Check the release build. If it failed, inspect logs, fix the cause, and rerun."
```

每个工作日在纽约时间上午 9:00 运行早间分拣，并自动适配夏令时切换：

```bash
paseo schedule create \
  --cron "0 9 * * 1-5" \
  --timezone America/New_York \
  --name morning-triage \
  --provider codex/gpt-5.5 \
  --cwd ~/dev/my-app \
  "Review overnight CI failures and summarize anything urgent."
```

查看与控制已有的定时任务：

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

在运行中的 Paseo Agent 会话内，使用 [`paseo heartbeat`](/docs/reference/cli#paseo-heartbeat) 为同一段对话管理 heartbeat：

```bash
paseo heartbeat create \
  --cron "*/20 * * * *" \
  --name heartbeat \
  "Check the current task state and continue with the next useful step."

paseo heartbeat update <id> --cron "*/10 * * * *"
paseo heartbeat delete <id>
```

heartbeat CLI 命令依赖 Paseo 在 Agent 会话内自动注入的 `PASEO_AGENT_ID`，并且只接受原始 `--cron` 表达式。

针对远程 daemon 执行命令时，请使用 `paseo --host <target> schedule ...`。创建任务时显式指定远程主机上的 `--cwd`，或传入 `--workspace <id>` 使用已有工作区。

### 在工作区中运行 {#run-in-a-workspace}

用 `--workspace <id>` 让每次执行都在已有的工作区中进行。定时任务会使用该工作区的目录，因此可以省略 `--cwd`。使用 `--host` 时，`--workspace` 同样替代 `--cwd`。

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

`paseo schedule ls` 会在单独的一列显示工作区。要更换工作区，或恢复为每次运行创建新工作区，可以更新任务。

```bash
paseo schedule update <id> --workspace <other-workspace-id>
paseo schedule update <id> --no-workspace
```

`--no-workspace` 会保留任务当前使用的目录，也就是原工作区的目录。要同时更改目录，请加上 `--cwd`。

请选择普通工作区。归档行为和目标不可用时的处理见[在一个工作区中运行](#run-in-one-workspace)。如果主机缺少这项功能，命令会提示更新主机。

### 投递结果 {#deliver-results}

插件可以注册[出站渠道](/docs/reference/plugins#outbound-channels)，例如聊天集成。传入 `--deliver <channel:to>` 后，每次运行的结果（包括失败的运行）都会投递到指定目的地。

```bash
paseo schedule create --cron "0 9 * * 1-5" --name standup \
  --deliver chat:general \
  "Summarize yesterday's merged PRs."
paseo schedule update <id> --deliver chat:releases
paseo schedule update <id> --no-deliver
```

第一个 `:` 前是渠道 ID，其余部分是由该渠道解释的目的地地址。`paseo schedule channels` 会列出正在运行的插件提供的渠道和目的地，以及要传入的 `to` 值。

```bash
paseo schedule channels
# CHANNEL  LABEL      DESTINATION  TO
# chat     Team chat  General      general
# chat     Team chat  Releases     releases
```

无法列出目的地的渠道会显示 `(unavailable: <error>)`。创建任务时不会检查渠道。`schedule inspect` 显示投递目标，`schedule logs` 显示每次运行的投递状态。投递失败会记入运行记录，运行本身的状态保持独立。Paseo 不会重试投递。

### 插件自动化 {#plugin-automations}

`paseo automation` 是 `paseo schedule` 同一命令树的别名。这些选项需要主机支持 `features.automations`。应用也可以编辑这些自动化，未知类型的触发器和项目来源生成的自动化只读显示。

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

重复传入 `--on source:event[,k=v...]` 可添加多个事件触发器，`--every` 或 `--cron` 可添加一个时钟触发器。只传 `--on` 会创建 `cadence:none`。更新时会整体替换事件列表。`--clear-on` 清空事件列表，`--no-clock` 移除时钟。没有触发器时仍可手动运行。

`--action` 与 `provider`、`mode`、`thinking`、`workspace`、`cwd` 等 Agent 目标选项互斥。可重复传入 `--param k=v`，或用 `--params-json` 传入嵌套对象。`--param` 优先于 JSON 中的同名键。未加引号的数字和布尔值保留其类型。参数选项会整体替换参数对象。单独更新 `--timeout` 会保留动作的其他字段，超时最长 60 分钟。

`actions` 和 `triggers` 可查看已注册的动作、参数 schema 和事件源。列表和详情显示触发器和动作。日志记录触发来源和合并的待处理事件数。手动事件测试会跳过去重。

事件运行计入运行次数限制并遵守到期时间。事件运行和手动运行都不会改变下一次时钟触发的时间。手动运行后任务保持活跃。限流暂停时可用 `schedule inspect` 查看 `PauseReason`，处理原因后用 `schedule resume` 恢复。关于重放、合并、循环防护和入口限流，见[事件契约](/docs/reference/plugins#automation-actions-and-events)。

旧客户端会隐藏动作目标和无时钟的记录，并以旧格式接收其余记录。降级 daemon 前请备份状态。旧 daemon 会跳过动作或无时钟的记录，重写其他兼容记录时可能丢失事件触发器。

### 项目来源 {#project-sources}

在项目 `paseo.json` 的 `automations` 对象中定义自动化。键须匹配 `[a-z][a-z0-9-]*`。定义包含 `prompt`、`target`（`action` 或 `new-agent`）和 `triggers`（可包含事件，以及最多一个 `every` 或 `cron` 时钟）。仓库中 `new-agent` 的配置只填写 `title`，Provider 和模型在本机设置。仓库的投递配置只声明 `channel`，该渠道的收件人在本机设置。Git 项目从默认分支的本地引用读取已提交的文件。Paseo 在启动时、每十分钟及手动请求时扫描。

用 `paseo automation source scan` 发现定义，`source ls` 列出来源，`source show <id>` 查看当前定义、已批准定义、本机覆盖以及指纹。用 `source set <id> --deliver chat:me`、`--provider <provider/model>` 或 `--param key=value` 设置本机覆盖。参数浅合并。审阅后，用 `source enable <id> --fingerprint <sha256>` 批准。`set` 和 `enable` 都需要直连主机的人工会话以及 `daemon.manage` 权限。设置覆盖时保留暂停状态。其他来源操作需要 `automation.manage`。主机须支持 `features.automationSources`。

定义变更后自动暂停，重新批准后才恢复。缺少动作或事件插件时，`ERROR` 列会显示错误，任务无法批准。用 `source disable <id>` 暂停，用 `source forget <id>` 删除本机来源记录和生成的定时任务。定义被移除时，来源标记为已从项目中移除，并保留历史。请通过 `source` 子命令管理这类任务。

## 运行周期与时区 {#cadence-and-time-zones}

cron 是标准的周期格式（`--cron "<5-field expr>"`）。对于新建 Agent 的定时任务，`--every <duration>` 支持 `5m` 或 `1h` 等常见预设，并会将其编译为 cron，而不是保存以创建时间为基准的滚动间隔。

定时任务默认使用 UTC 时区。传入 `--timezone <IANA>`（例如 `America/New_York`）即可按当地墙上时间解析 cron 字段。Paseo 仍以 UTC 时间戳存储 `nextRunAt`，但会按该时区计算下一次触发时刻，因此周期任务在夏令时切换前后仍保持在相同的当地时间运行。

默认情况下，定时任务会等待下一次匹配的 cron 时刻。创建时传入 `--run-now` 可立即触发一次运行。

## 保留运行工作区 {#keep-run-workspaces}

新建 Agent 的定时任务默认在每次运行时创建工作区。开启 **运行结束后归档**（Archive on finish）后，Paseo 会在运行结束时归档该工作区及其 Agent 会话。Paseo 管理的 worktree 会在其中最后一个活跃工作区归档后移除。绑定已有工作区的定时任务见[在一个工作区中运行](#run-in-one-workspace)。

如果想让每次运行的工作区保持活跃直到你手动归档，请关闭 **运行结束后归档**：

- **在应用中**：在 **自动化** 视图中打开该任务，关闭 **运行结束后归档** 并保存。
- **在 CLI 中**：为 `paseo schedule create` 或 `paseo schedule update` 传入 `--no-archive-on-finish`。
- **通过 MCP**：向 [`create_schedule`](/docs/reference/mcp#create_schedule) 或 `update_schedule` 传入 `archiveOnFinish: false`。

在创建 Agent 会话之前就失败的运行仍会被清理。使用 **Project directory** 隔离时，归档该工作区不会改动项目目录本身。

持久化字段为布尔值 `target.config.archiveOnFinish`（默认为 `true`）。heartbeat 复用已有会话，没有此选项。
