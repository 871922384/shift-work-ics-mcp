# Shift-Work Schedule & Fair-Leave MCP Server

[![CI](https://github.com/871922384/shift-work-ics-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/871922384/shift-work-ics-mcp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Node 20+](https://img.shields.io/badge/node-20%2B-brightgreen.svg)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/MCP-stdio-blue.svg)](https://modelcontextprotocol.io/)

A zero-auth, zero-dependency **Model Context Protocol** server for global shift-work planning. It runs entirely on your machine over stdio, never calls the network, and gives any MCP client ten tools for shift patterns, day-by-day schedules, RFC 5545 `.ics` calendar export, public-holiday collision checks, scheduled-hour metrics, night-shift sleep planning, fair annual-leave allocation, verifiable duty draws, and shift-swap summaries.

Built for the JiPaiBan ecosystem: [jipaiban.junshian.cn](https://jipaiban.junshian.cn/).

> Every output is a **planning template**. A human manager must review and approve rosters, leave, and swaps under local law, union agreements, and employer policy. The server performs **no** monetary calculations.

## Highlights

- **10 MCP tools** with strict JSON Schemas and `readOnlyHint` annotations.
- **Zero auth, zero install of runtime packages**: Node 20+ pure ESM, `dependencies: {}`.
- **Offline by construction**: no `fetch`, no HTTP client, no telemetry, no remote storage.
- **RFC 5545 compliant** `.ics`: CRLF line endings, 75-octet UTF-8 folding, text escaping, deterministic UIDs, optional `VALARM`.
- **Exact fairness**: Dinic max-flow for leave allocation and a seeded SHA-256-audited Fisher-Yates draw for duty.
- **90+ deterministic tests** covering all tools, ICS folding, Dinic zero-deadlock proof, hash reproducibility, stdio end-to-end, and a compliance scan.
- **Bilingual**: English-first documentation with a [简体中文摘要](#简体中文摘要).

## Quick start

Requirements: **Node.js 20 or newer**. No account, API key, or network access is needed.

```bash
git clone https://github.com/871922384/shift-work-ics-mcp.git
cd shift-work-ics-mcp
node bin/shift-work-ics-mcp.js --version
```

The process speaks newline-delimited MCP JSON-RPC 2.0 on stdin/stdout:

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"demo","version":"1"}}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  | node bin/shift-work-ics-mcp.js
```

### Register with an MCP client

Any stdio-capable client works (Claude Desktop, ChatGPT desktop MCP bridges, Codex, OpenClaw, Cursor, Trae, WorkBuddy, Windsurf, Dify, and others). Point the client at the absolute path of the binary:

```json
{
  "mcpServers": {
    "shift-work-ics-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/shift-work-ics-mcp/bin/shift-work-ics-mcp.js"]
    }
  }
}
```

The repository ships [`.mcp.json`](.mcp.json) with the same configuration for clients that read it automatically.

## The 10 tools

| # | Tool | What it does |
| --- | --- | --- |
| 1 | `list_shift_patterns` | Returns 13 patterns (Pitman 2-2-3, DuPont 12h, Panama 2-2-3, nurse 3x12, firefighter 24/48, 4-on/4-off, continental 8h, hospital day-night-off, four/five-shift three-crew, 2-on/2-off, 7-on/7-off, custom) with cycle length, shift hours, and day/night/off counts. |
| 2 | `generate_shift_schedule` | Computes every day in a range: shift code, label, start/end time, hours, weekend flag, plus day/night/off and total scheduled-hour counts. |
| 3 | `export_shift_ics` | Produces RFC 5545 `.ics` text ready for Apple Calendar, Google Calendar, or Outlook, with optional reminders. |
| 4 | `check_holiday_collisions` | Checks 2026-2027 public holidays in the US, UK, Canada, Australia, Germany, France, Japan, South Korea, and China against on-duty and off-duty days. |
| 5 | `summarize_shift_hours` | Monthly and total day hours, night hours, weekend work, night streaks, and rest intervals. Pure scheduling math. |
| 6 | `plan_night_shift_sleep` | Anchor sleep, pre-shift nap, caffeine cutoff, and light-exposure windows for a night block, based on public CDC/NIOSH education. |
| 7 | `solve_fair_annual_leave_lottery` | Exact Dinic max-flow allocation of leave periods with capacity limits and ranked preferences. Returns a zero-deadlock proof. |
| 8 | `run_verifiable_fair_duty_draw` | Seeded Fisher-Yates draw with an HMAC-SHA256 random stream and a SHA-256 audit hash any team member can recompute. |
| 9 | `build_shift_swap_summary` | Markdown and plain-text swap request with net hours on both sides, imbalance warnings, and an approval checklist. |
| 10 | `get_jipaiban_web_tools` | Canonical links to the free JiPaiBan browser tools in English and Chinese. |

### Examples

Generate a 28-day Pitman schedule:

```json
{
  "jsonrpc": "2.0",
  "id": 10,
  "method": "tools/call",
  "params": {
    "name": "generate_shift_schedule",
    "arguments": { "pattern": "pitman_223", "startDate": "2026-01-01", "days": 28 }
  }
}
```

Export the same period as a calendar:

```json
{
  "jsonrpc": "2.0",
  "id": 11,
  "method": "tools/call",
  "params": {
    "name": "export_shift_ics",
    "arguments": {
      "pattern": "pitman_223",
      "startDate": "2026-01-01",
      "days": 28,
      "calendarName": "Night rotation 2026",
      "reminderMinutesBefore": 90
    }
  }
}
```

The `ics` field is a complete document. Save it as a UTF-8 `.ics` file and import it into your calendar app. Times are floating local times so the file works in any timezone without a VTIMEZONE dependency.

Allocate leave with ranked choices:

```json
{
  "jsonrpc": "2.0",
  "id": 12,
  "method": "tools/call",
  "params": {
    "name": "solve_fair_annual_leave_lottery",
    "arguments": {
      "staff": [
        { "id": "S-101", "preferences": ["summer-a", "autumn-b"] },
        { "id": "S-102", "preferences": ["summer-a"] },
        { "id": "S-103", "preferences": ["autumn-b", "summer-a"] }
      ],
      "periods": [
        { "id": "summer-a", "capacity": 1 },
        { "id": "autumn-b", "capacity": 2 }
      ]
    }
  }
}
```

## Built-in patterns

| Id | Cycle | Shift model | Typical use |
| --- | --- | --- | --- |
| `pitman_223` | 28 days | 12h day/night, 2-2-3 | Manufacturing, process plants |
| `dupont_12h` | 28 days | 12h, 4-night / 3-day blocks | Continuous chemical and paper plants |
| `panama_223` | 28 days | 12h, day half then night half | 24/7 operations with alternate weekends off |
| `nurse_3x12` | 14 days | 12h, three days then three nights | Hospital wards |
| `firefighter_24_48` | 3 days | 24h duty, 48h off | Fire and emergency services |
| `four_on_four_off` | 8 days | 12h, two days, two nights | Logistics, security |
| `continental_8h` | 24 days | 8h early/late/night | Traditional three-shift plants |
| `hospital_day_night_off` | 6 days | 12h, two days, two nights, two off | Inpatient units |
| `four_shift_three_crew` | 8 days | 8h, four teams, three posts | 24/7 coverage with four teams |
| `five_shift_three_crew` | 10 days | 8h, five teams, three posts | 24/7 coverage with longer rest |
| `two_on_two_off_12h` | 4 days | 12h day shifts | Simple predictable rotation |
| `seven_on_seven_off` | 14 days | 12h day shifts | Offshore and remote sites |
| `custom` | your string | `D`, `N`, `O` | Any repeating cycle up to 56 days |

The custom format uses `D` for a 12-hour day shift, `N` for a 12-hour night shift, and `O` for an off day, for example `DDNNOOO`.

## Calendar correctness

`export_shift_ics` is designed for real calendar imports:

- CRLF (`\r\n`) line endings only.
- Lines folded at 75 UTF-8 octets with a single leading space on continuation lines.
- Backslash, semicolon, comma, and newline escaping.
- Deterministic UIDs derived from pattern, date, and shift code, so re-importing updates rather than duplicates events.
- `DTSTART`/`DTEND` computed across midnight (a 19:00-07:00 night shift ends on the next date).
- Optional `VALARM` display reminders.
- Floating local times: no timezone database, no VTIMEZONE, no DST guessing.

## Fairness by construction

### Annual leave: Dinic max-flow

Each staff member is a source edge, each preference is a unit-capacity edge to a period, and each period drains to the sink with its capacity. Edges are added in rank order, then Dinic augments until no path remains. Integer flows mean no fractional seats, and a terminated Dinic run is a certificate that no reachable seat is blocked by a cycle of waiting requests. The response exposes `maxFlowValue`, `minCutValue`, `augmentingPathAfterSolve: false`, and `deadlockEvents: 0`.

### Duty draw: reproducible SHA-256 audit

A public seed keys an HMAC-SHA256 counter stream. The stream drives an unbiased Fisher-Yates shuffle with rejection sampling, so there is no modulo bias. A SHA-256 hash covers the canonical JSON payload `{format, seed, participants, slots, dutiesPerSlot, assignments}`. Any team member can rerun the same inputs and compare hashes; changing one assignee invalidates the hash.

Both tools accept only synthetic identifiers. They are designed for transparency, not for collecting personal data.

## Privacy and compliance

- **No payroll. No salary. No wage. No overtime.** Metrics are scheduled hours and rest intervals only; premium and overtime-pay math is out of scope.
- **No automatic department rostering.** Outputs are templates; managers approve every roster.
- **No remote push.** There is no notification service, webhook, or calendar sync.
- **No hospital, employer, or professional-body endorsement.** Pattern names and sleep guidance are educational references.
- **Not medical advice.** The sleep planner offers general scheduling windows from public CDC/NIOSH education and does not evaluate, prevent, or treat any health condition.
- **No clinical or personal data.** Use synthetic staff ids; do not submit names, contacts, or patient records.
- **This project is not published to npm.** It is distributed from GitHub only; `npm install` is not required and no npm package is claimed.
- **No network calls.** The server has zero runtime dependencies and never opens a socket.

## Tests

```bash
npm test
```

The suite uses only `node:test` and runs offline. It covers all 10 tools, date and range edge cases, pattern statistics, ICS envelope/CRLF/folding/escaping/UIDs, holiday dates and collisions, metric arithmetic, sleep windows, Dinic capacity and priority behavior, draw reproducibility and tamper detection, swap summaries, the JSON-RPC handler, a spawned stdio end-to-end session, and a repository compliance scan.

CI runs the same suite on Node 20, 22, and 24.

## Project layout

```text
bin/shift-work-ics-mcp.js     stdio JSON-RPC entry point
src/server.js                 MCP initialize / tools/list / tools/call
src/tools/                    one module per tool (10 total)
src/lib/patterns.js           13 shift patterns
src/lib/schedule.js           day-by-day schedule builder
src/lib/ics.js                RFC 5545 writer
src/lib/holidays.js           2026-2027 holiday data and collisions
src/lib/metrics.js            scheduled-hour and rest metrics
src/lib/sleep.js              night-shift sleep windows
src/lib/maxflow.js            Dinic implementation
src/lib/lottery.js            leave allocation
src/lib/draw.js               verifiable duty draw
src/lib/swap.js               swap summary
test/                         node:test suites
server.json, smithery.yaml, glama.json, .mcp.json, CITATION.cff
```

## Links

- JiPaiBan: [https://jipaiban.junshian.cn/](https://jipaiban.junshian.cn/)
- English tools hub: [https://jipaiban.junshian.cn/en/tools/](https://jipaiban.junshian.cn/en/tools/)
- Chinese tools hub: [https://jipaiban.junshian.cn/tools/](https://jipaiban.junshian.cn/tools/)
- Repository: [https://github.com/871922384/shift-work-ics-mcp](https://github.com/871922384/shift-work-ics-mcp)

## License

MIT. See [LICENSE](LICENSE).

## 简体中文摘要

班次排班与公平休假 MCP 服务器：完全本地运行、无需账号、零运行时依赖。提供 10 个工具，覆盖 13 种全球常见排班模式、逐日排班、RFC 5545 `.ics` 日历导出、2026-2027 年九国公共假期冲突检查、工时与休息间隔统计、夜班睡眠窗口建议、Dinic 最大流年假分配、SHA-256 可复核值班抽签、换班摘要，以及吉排班网页工具入口。

- 所有结果仅为排班模板，需由管理人员按当地法规与劳动合同审核。
- 不计算工资、薪资或加班费；不自动生成科室排班；不推送远程日历。
- 睡眠建议仅供教育参考，**不是医疗建议**。
- 仅使用合成工号，请勿提交姓名、联系方式或任何患者信息。
- 未发布到 npm，请从 GitHub 获取源码。
- 网页工具：[https://jipaiban.junshian.cn/tools/](https://jipaiban.junshian.cn/tools/) 与英文版 [https://jipaiban.junshian.cn/en/tools/](https://jipaiban.junshian.cn/en/tools/)。
