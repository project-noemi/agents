# Antigravity Remote Agents — Cloud Execution, Automations, and Swarms

**Antigravity Remote Agents** run Google Antigravity sessions in isolated, Google-managed cloud environments accessible from [antigravity.google.com](https://antigravity.google.com), the **Antigravity App**, **Antigravity Mobile** (Android, iOS, iPadOS), and **Antigravity CLI** (`agy --remote-agent`). Because execution happens in the cloud, tasks keep running when your laptop is asleep or closed.

Among hosted always-on surfaces, Remote Agents have the cleanest native alignment with repository rules — **with important eligibility and feature restrictions for Google Workspace work accounts** that must be checked before recommending them to a business team.

## Core Capabilities

- **Automatic repository rule loading:** `AGENTS.md` and `GEMINI.md` files in attached repositories (and in persistent `~/.gemini`) load automatically as `always_on` rules into every remote conversation. Repository skills committed under `.agents/skills/` and uploaded personal skills are also available.
  - *Layer note:* Antigravity treats plain `@path` lines in `GEMINI.md` as canonical workspace path pointers rather than inline file expansions (unlike `@[label](path)`). Agents therefore still follow `AGENTS.md`'s instruction to read `AGENTS.layers` and each listed layer explicitly with file tools.
- **Cloud Scheduled Automations:** run recurring prompts on a cron-like schedule in the cloud while your local machine is offline.
- **Swarms (`/swarm`):** split complex tasks across parallel named workers and a verifier coordinating on a shared message board.
- **Environment setup & secrets:** configure reproducible setup commands in `.agents/environment.json` (or a project setup script via `/env-setup`), and store credentials as **Network secrets** (proxy-injected only on outbound HTTPS requests to allowed hosts, never exposed inside the shell) or **Environment variables**.

## Eligibility And Google Workspace Restrictions (Check First)

Account type changes what Remote Agents can do:

| Account / Plan | Remote Agents? | Scheduled Automations? | GitHub Repos & OAuth Workspace Plugins (Gmail/Drive/Calendar)? |
| --- | --- | --- | --- |
| **Personal Google Account** (Free / AI Plus) | Yes | No | Yes |
| **Personal Google Account** (Google AI Pro / AI Ultra) | Yes | Yes | Yes |
| **Google Workspace — Team Standard / Team Premium** (Gemini for business) or **Workspace Pay-As-You-Go** | Only when an admin enables **Hosted remote agents** (off / fail-closed by default) in the **Gemini Admin Console** (`gemini.admin.google.com`) | Yes (once enabled) | **Not available on Remote Agents** for work accounts (personal accounts only) |
| **Unlicensed Workspace (Antigravity Starter Quota)**, standalone Gemini Team free trials, or **Gemini Enterprise** | **No** | No | No |

### What This Means For Google Workspace Teams

If a business user has a Google Workspace work account without Gemini Enterprise:

- Remote Agents **cannot connect GitHub repositories** and **cannot use OAuth Marketplace plugins** (Gmail, Docs, Sheets, Slides, Drive, Calendar) on a work account.
- **Recommended alternative for Workspace teams:** run local **Antigravity CLI (`agy`)** or the **Antigravity App** against a local checkout (optionally paired with **Antigravity Remote Control** on an admin-enabled host, or orchestrated through [`t3-code-orchestrator.md`](t3-code-orchestrator.md)), using [`gws`](../mcp-setup/gws-cli-machine-setup.md) or Fetch-on-Demand MCP servers for Google Workspace access.
- **Billing guardrail:** never send Google Workspace users to `one.google.com/ai/credits` or the CLI `/credits` command (those are for personal Google One accounts only). Organization quotas, prepaid AI credits, and **Hosted remote agents** are managed by the domain administrator in `gemini.admin.google.com`.

## Remote Agents vs. Remote Control

| Dimension | Remote Agents | Remote Control |
| --- | --- | --- |
| Where execution runs | Isolated, Google-managed cloud environment | Your own workstation or server |
| Host machine requirement | None; runs with laptop closed | Host machine must stay powered on and online |
| Workspace access | Attached resources (subject to account rules above) | Local folders, local Git checkouts, local toolchains, and local `gws` / vault CLIs |

## Security And Governance Rules

Remote Agents must operate inside [`orchestrator-runtime-contract.md`](orchestrator-runtime-contract.md):

- **Prefer Network secrets over Environment variables:** Network secrets are injected by the outbound proxy for specific allowed hosts and cannot be read or printed by shell commands inside the sandbox.
- **Never hardcode secrets in `.agents/environment.json`** or project setup scripts.
- **Machine-identity PRs:** if a remote agent opens pull requests against a NoéMI repository, inject `AGENT_GH_TOKEN` (the `noemi-agent` fine-grained PAT) and `AGENT_GH_EXPECTED_LOGIN=noemi-agent` through the environment credential settings and open PRs via `node scripts/agent-pr.js` or `bash scripts/agent-gh.sh` (see [`../MACHINE_IDENTITY.md`](../MACHINE_IDENTITY.md) § Scheduled-session environment contract).
- **Human-only approval and merge:** never grant automated merge rights to a remote agent session.

## Related Docs

- [`google-local-workspace.md`](google-local-workspace.md)
- [`gemini-workspace-quickstart.md`](gemini-workspace-quickstart.md)
- [`t3-code-orchestrator.md`](t3-code-orchestrator.md)
- [`claude-duet.md`](claude-duet.md)
- [`orchestrator-runtime-contract.md`](orchestrator-runtime-contract.md)
- [`../configuration-layers.md`](../configuration-layers.md)
- [`../MACHINE_IDENTITY.md`](../MACHINE_IDENTITY.md)

## Official References

- [Antigravity Remote Agents](https://antigravity.google/docs/remote-agents/)
- [Antigravity Rules (`AGENTS.md`, `GEMINI.md`, `.agents/rules/`)](https://antigravity.google/docs/rules)
- [Google Workspace accounts in Antigravity](https://antigravity.google/docs/workspace)
- [Migrating from Gemini CLI to Antigravity CLI](https://antigravity.google/docs/cli/gcli-migration)
