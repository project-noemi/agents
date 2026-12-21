# Google Local Workspace

This guide explains the Google stack as a **local agentic workspace**:

- **Antigravity CLI (`agy`)** as the operational core (Google transitioned Gemini CLI to Antigravity CLI in May 2026)
- **Antigravity App and IDE extensions** as the visual multi-pane workspace layer on top of the same harness

For NoeMI, the key idea is simple: Antigravity App makes the experience friendlier, while Antigravity CLI (`agy`) keeps builder habits reproducible, scriptable, and transparent. For cloud execution with the laptop closed, see [`antigravity-remote-agents.md`](antigravity-remote-agents.md).

If your actual problem is "how do I get Google Workspace working on this machine for Antigravity, Claude, Codex, and Grok Build without losing my mind?", start with [`../mcp-setup/gws-cli-machine-setup.md`](../mcp-setup/gws-cli-machine-setup.md).

## What This Stack Is Good At

- Google Workspace-heavy day-to-day work
- document research and synthesis
- drive and calendar exploration
- moving from ad-hoc work into governed automation

## Why Antigravity CLI (`agy`) Matters

Antigravity CLI is not just a coding shell. It is the easiest Google-side surface to:

- launch under `infisical run` or `op run`
- read `AGENTS.md` and `GEMINI.md` natively
- manage plugins, skills (`.agents/skills/`), and MCP configs (`.agents/mcp_config.json` / `~/.gemini/config/mcp_config.json`)
- run from SSH, WSL, or a remote shell
- standardize across a practitioner cohort

Useful CLI commands:

```bash
# Install on macOS / Linux / ChromeOS Linux
curl -fsSL https://antigravity.google/cli/install.sh | bash

# Install on Windows PowerShell
irm https://antigravity.google/cli/install.ps1 | iex

# Sign in / check status
agy login --status

# Migrate legacy Gemini CLI extensions and settings into native plugins
agy plugin import gemini
```

## Where Antigravity App Fits

The Antigravity App (desktop) and IDE extensions share the same underlying rules, skills, and MCP config as `agy`. They are useful when you want:

- a visual multi-pane environment with inline diffs and artifact review
- parallel conversations and remote control from mobile
- a smoother on-ramp for less terminal-comfortable builders

> **Workspace note:** The standalone Antigravity IDE does not support Google Workspace or enterprise accounts. Workspace and enterprise users should use the **Antigravity App**, **Antigravity CLI (`agy`)**, or **Antigravity IDE extensions**.

The practical NoeMI stance is:

- use `agy` to establish and verify the working setup
- use the Antigravity App as the visual operating layer on top of that

## Recommended Configuration Pattern

### 1. Start With Antigravity CLI (`agy`)

Install and validate `agy` first. This keeps the setup reproducible even if a builder later prefers the Antigravity App.

If you are migrating from an older Gemini CLI setup, run:

```bash
agy plugin import gemini
```

If you want one shared local Google Workspace substrate across Antigravity, Claude Code, Codex, and Grok Build, use [`../mcp-setup/gws-cli-machine-setup.md`](../mcp-setup/gws-cli-machine-setup.md). For the Google-first walkthrough, see [`gemini-workspace-quickstart.md`](gemini-workspace-quickstart.md).

### 2. Configure MCP Servers Through Standalone JSON Profiles

Antigravity separates MCP servers from user preferences into dedicated JSON files:

- global servers: `~/.gemini/config/mcp_config.json`
- workspace servers: `.agents/mcp_config.json`

Register the **wrapper command** (never raw credentials) so secrets resolve only at runtime:

```json
{
  "mcpServers": {
    "my-server": {
      "command": "op",
      "args": ["run", "--env-file=.env.template", "--", "node", "path/to/server.js"]
    }
  }
}
```

Remote MCP servers must use **Streamable HTTP** (`serverUrl`); legacy HTTP+SSE endpoints are not supported.

### 3. Keep Secret Injection Outside The Client Config

Do not paste OAuth tokens, API keys, or Microsoft / Google client secrets into local config files.

Prefer wrapper-based launches such as:

```bash
infisical run --env=dev -- agy
op run --env-file=.env.template -- agy
```

### 4. Then Use Antigravity App As The Friendlier Surface

Once `agy`, plugins, and any MCP server launches are understood, the Antigravity App becomes much easier to trust because both surfaces share `~/.gemini/config/` and `.agents/`.

## Strengths

- strong fit for Google Workspace-first teams
- native `AGENTS.md`, `GEMINI.md`, and `.agents/skills/` support
- clean progression from terminal (`agy`) to desktop App to cloud [Remote Agents](antigravity-remote-agents.md)

## Weaknesses

- Google Workspace admin controls (Gemini Admin Console) govern plan eligibility, third-party models, and Remote Agents; personal Google One billing does not apply to Workspace accounts
- plain `@path` lines in `GEMINI.md` act as workspace path pointers rather than inline file expansions, so agents must still read `AGENTS.layers` explicitly

## Recommended Next Docs

- [`antigravity-remote-agents.md`](antigravity-remote-agents.md)
- [`agentic-local-workspaces.md`](agentic-local-workspaces.md)
- [`../mcp-setup/gws-cli-machine-setup.md`](../mcp-setup/gws-cli-machine-setup.md)
- [`gemini-workspace-quickstart.md`](gemini-workspace-quickstart.md)
- [`../mcp-setup/google-workspace-agentic-clients.md`](../mcp-setup/google-workspace-agentic-clients.md)
- [`../mcp-setup/microsoft-365-agentic-clients.md`](../mcp-setup/microsoft-365-agentic-clients.md)

## Official References

- [Google Antigravity Getting Started](https://antigravity.google/docs/getting-started)
- [Migrating from Gemini CLI to Antigravity CLI](https://antigravity.google/docs/cli/gcli-migration)
- [Google Workspace accounts in Antigravity](https://antigravity.google/docs/workspace)
