# Antigravity CLI (`agy`) + Google Workspace Quickstart

> **Before 1 February 2027:** the `gws` CLI and the Workspace plugin in this guide are not the access paths Google names for agents. From that date Google requires external AI agents to use its hosted Workspace MCP servers or the official CLI, `gwscli`. For new agent setups, start with [`gwscli` or a Google-hosted MCP server](../mcp-setup/google-workspace-agentic-clients.md#antigravity-cli-agy).

> **Transition note:** Google transitioned Gemini CLI to **Antigravity CLI (`agy`)** in May 2026 and retired Gemini CLI for AI Pro/Ultra and free accounts in June 2026. This filename is kept for link stability; use `agy` for all new setups and `agy plugin import gemini` if you are migrating an older Gemini CLI extension.

This is the supported path for a human using Antigravity CLI (`agy`) directly with Google Workspace.

Use this guide when you want ad-hoc, interactive work such as:

- searching Google Drive
- summarizing Google Docs
- checking Gmail or Calendar manually
- drafting content before handing it to another system

This path uses Antigravity plugins or the shared local `gws` CLI. It does **not** use the generic `GOOGLE_CLIENT_ID` / `GOOGLE_REFRESH_TOKEN` environment-variable pattern described in the generic MCP setup guide, and it does **not** configure n8n credentials.

If you want the **shared-machine** `gws` CLI path that Antigravity, Claude Code, Codex, and Grok Build can all use on the same workstation, start with [`../mcp-setup/gws-cli-machine-setup.md`](../mcp-setup/gws-cli-machine-setup.md) first.

For the broader comparison between Antigravity, Claude Code, Codex, and Grok Build as local agentic workspaces, start with [`agentic-local-workspaces.md`](agentic-local-workspaces.md) and [`google-local-workspace.md`](google-local-workspace.md).

If you want repeatable event-driven automation, use [`../examples/n8n-google-workspace-quickstart.md`](../examples/n8n-google-workspace-quickstart.md) instead.

## What This Path Is Good For

- individual builders and operators
- discovery work and document lookup
- low-volume, human-reviewed tasks
- prototyping before converting a flow into n8n

## What This Path Is Not

- not the right path for background automation
- not the right path for shared team credentials
- not the right path for webhook-driven business workflows
- not a replacement for n8n credential setup

## Prerequisites

- Antigravity CLI (`agy`) installed:
  - macOS / Linux / ChromeOS Linux: `curl -fsSL https://antigravity.google/cli/install.sh | bash`
  - Windows PowerShell: `irm https://antigravity.google/cli/install.ps1 | iex`
- a personal Google Account or a Google Workspace account
- a local browser for sign-in, or `agy login --no-browser` for headless/SSH environments
- this repository checked out locally

## Step 1: Connect Google Workspace

Choose **one** of these local options:

- **Option A (recommended for multi-tool workstations):** install and authenticate `gws` from [`../mcp-setup/gws-cli-machine-setup.md`](../mcp-setup/gws-cli-machine-setup.md), or install it as an Antigravity plugin:
  ```bash
  agy plugin install https://github.com/googleworkspace/cli
  ```
- **Option B (direct Workspace plugin or migrating from Gemini CLI):** install the Workspace plugin or convert an existing Gemini CLI extension:
  ```bash
  agy plugin install https://github.com/gemini-cli-extensions/workspace
  # or, if you already had Gemini CLI extensions installed locally:
  agy plugin import gemini
  ```

> **Note for Google Workspace work accounts:** On cloud [Antigravity Remote Agents](antigravity-remote-agents.md), OAuth Marketplace plugins (Gmail, Drive, Docs, Sheets, Slides, Calendar) are available on personal Google Accounts only. Use local `agy` + `gws` (or an approved Workspace MCP server) for work accounts.

## Step 2: Sign In To Antigravity

For most local setups, authenticate `agy` with your Google or Workspace account:

```bash
agy login
agy login --status
```

For SSH, WSL, or another environment without a local browser:

```bash
agy login --no-browser
```

## Step 3: Activate Only the Google Protocols You Actually Need

Edit [`mcp.config.json`](../../mcp.config.json) so the generated context includes only the Google protocols relevant to the task at hand.

Example for lightweight document research:

```json
{
  "active_mcps": [
    "google-docs",
    "google-drive"
  ]
}
```

Example for executive-assistant style work:

```json
{
  "active_mcps": [
    "gmail",
    "google-calendar",
    "google-drive"
  ]
}
```

## Step 4: Regenerate Context

```bash
node scripts/generate_all.js
npm run validate
```

This keeps `GEMINI.md` and `CLAUDE.md` aligned with the repository rules and configuration layers.

## Step 5: Start Antigravity CLI with the Right Security Wrapper

If your session also needs non-Google secrets, run `agy` under `infisical run` or `op run` as usual:

```bash
infisical run --env=dev -- agy
```

If the task only needs your signed-in Workspace plugin or local `gws` setup and no additional secrets, a normal `agy` launch is enough.

## First Tasks to Prove the Setup

Start with low-risk reads:

- "Find the Google Doc named 'Quarterly Planning' in Drive."
- "Summarize the last update made to that document."
- "What is on my calendar tomorrow?"

Only after that should you move into mutating actions such as drafting emails or creating documents.

## Common Mistakes

- setting `GOOGLE_CLIENT_ID` and expecting `agy` plugins or `gws` to automatically use it
- assuming n8n Google credentials configure Antigravity CLI
- enabling every Google protocol in `mcp.config.json` instead of the minimum needed set
- using this path for unattended background automation

## Security Notes

Workspace plugins and `gws` can read and modify Workspace data. Do not aim them at untrusted documents, emails, or shared content without human review. Treat Workspace data as a potential indirect prompt-injection surface.

## Related Guides

- [`gemini-mcp-setup.md`](gemini-mcp-setup.md) for modular context generation
- [`agentic-local-workspaces.md`](agentic-local-workspaces.md) for the builder-facing local workspace model
- [`google-local-workspace.md`](google-local-workspace.md) for Antigravity CLI plus Antigravity App positioning
- [`antigravity-remote-agents.md`](antigravity-remote-agents.md) for cloud Remote Agents, Automations, and Workspace eligibility
- [`../mcp-setup/google-workspace.md`](../mcp-setup/google-workspace.md) for generic Google MCP server auth patterns
- [`../mcp-setup/gws-cli-machine-setup.md`](../mcp-setup/gws-cli-machine-setup.md) for the shared-machine `gws` setup
- [`../mcp-setup/google-workspace-agentic-clients.md`](../mcp-setup/google-workspace-agentic-clients.md) for Google Workspace across Antigravity, Codex, Claude Code, and Grok Build
- [`../examples/n8n-google-workspace-quickstart.md`](../examples/n8n-google-workspace-quickstart.md) for repeatable automation
- [`../mcp-setup/google-n8n-credential-matrix.md`](../mcp-setup/google-n8n-credential-matrix.md) for Google vs n8n credential troubleshooting
