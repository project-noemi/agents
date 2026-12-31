# Google Workspace For Agentic Clients

This guide explains how to connect Google Workspace to the main local agentic clients used in Project NoeMI:

- Antigravity CLI (`agy`, Google's successor to Gemini CLI)
- Antigravity App and IDE extensions
- OpenAI Codex
- Claude Code app
- Claude Code CLI
- Grok Build (`grok`)

The important point is that **Google Workspace does not look the same in every client**.

If you want the most beginner-proof **single-machine** path first, start with [`gws-cli-machine-setup.md`](gws-cli-machine-setup.md). That gives Antigravity CLI, Claude Code, Codex, and Grok Build one shared local Google Workspace command surface before you decide whether you also need MCP or n8n.

## Shared Local Foundation: `gws`

For a personal desktop or laptop, the simplest stable foundation is often:

1. install `gws`
2. authenticate `gws`
3. prove one read-only Google Workspace command
4. let Gemini, Claude, Codex, or Grok Build use that same local CLI

This avoids making a beginner debug three different Google auth stories at once.

## Fast Decision Rule

| Client | Preferred Path | Why |
|------|----------------|-----|
| Antigravity CLI (`agy`) | `gws` + Antigravity plugin for local-machine use; Workspace plugin for direct Google-only workflows | `gws` is the best shared desktop foundation, and `agy plugin import gemini` migrates any older Gemini CLI extension |
| Antigravity App | Shares `~/.gemini/config/` and `.agents/` with `agy` | Treat `agy` as the setup anchor; note that cloud Remote Agents on Workspace work accounts cannot use OAuth Workspace plugins |
| OpenAI Codex | `gws` on the local machine first; MCP when you need a managed transport layer | Beginner-friendly first, then team-grade if needed |
| Claude Code app | `gws` on the local machine first; MCP when you need project- or team-scoped transport | Easier initial setup, then more structure later |
| Claude Code CLI | `gws` on the local machine first; MCP when you need explicit transport control | Keeps the first setup simpler |
| Grok Build | `gws` on the local machine first; MCP when you need a managed transport layer | Same shared-desktop foundation as Codex and Claude; install the CLI from [`../tool-usages/grok-build-local-workspace.md`](../tool-usages/grok-build-local-workspace.md) |

## Shared Security Rule

Do not paste Google OAuth secrets or refresh tokens into saved client config.

If the Google connection depends on a custom MCP server, register the **wrapper command**, not the secret itself.

Safe pattern:

```bash
op run --env-file=.env.template -- node path/to/google-workspace-mcp.js
```

Unsafe pattern:

- storing `GOOGLE_CLIENT_SECRET` directly in a local config file
- hardcoding bearer tokens in headers that get saved to disk

## Antigravity CLI (`agy`)

For the shared-machine `gws` path:

```bash
gws auth setup
agy plugin install https://github.com/googleworkspace/cli
agy
```

If you want the step-by-step machine guide, use [`gws-cli-machine-setup.md`](gws-cli-machine-setup.md).

For direct Google Workspace access via plugin (or migrating a legacy Gemini CLI extension):

```bash
agy plugin install https://github.com/gemini-cli-extensions/workspace
# or convert existing Gemini CLI extensions:
agy plugin import gemini
agy
```

Then complete the normal Google sign-in flow (`agy login`).

Use this path when you want:

- Drive search
- Docs summarization
- Gmail and Calendar assistance
- human-led local work

If you need a **custom** Google Workspace MCP server instead of a plugin, add it to `~/.gemini/config/mcp_config.json` (global) or `.agents/mcp_config.json` (workspace) using the Fetch-on-Demand wrapper command:

```json
{
  "mcpServers": {
    "googleWorkspace": {
      "command": "op",
      "args": ["run", "--env-file=.env.template", "--", "node", "path/to/google-workspace-mcp.js"]
    }
  }
}
```

## Antigravity App

Treat the Antigravity App as the visual Google workspace layer on top of `agy` habits. Both share `~/.gemini/config/` and `.agents/`.

Recommended pattern:

1. Validate the Google connection in Antigravity CLI (`agy`) first.
2. Confirm the correct Workspace account is in use (`agy login --status`).
3. Reuse the same plugin and `mcp_config.json` discipline when working in the Antigravity App.

For cloud execution, see [`../tool-usages/antigravity-remote-agents.md`](../tool-usages/antigravity-remote-agents.md) (on Workspace work accounts, Remote Agents do not support OAuth Gmail/Drive/Calendar plugins).

## OpenAI Codex

For a local machine, start with `gws` on `PATH` and let Codex use the shell first.

Use the MCP path when you need a reusable managed transport:

```bash
codex mcp add googleWorkspace -- op run --env-file=.env.template -- node path/to/google-workspace-mcp.js
```

For HTTP MCP servers:

```bash
codex mcp add googleWorkspace --url https://your-google-mcp.example.com/mcp
```

Validate with a low-risk read first:

- list a Drive file
- read a document title
- inspect calendar availability without writing changes

## Claude Code App

For a local machine, start with `gws` on `PATH` and let Claude use the shell first.

The more structured setup path is to register the server explicitly, then use the app as the interactive surface.

Example:

```bash
claude mcp add googleWorkspace -- op run --env-file=.env.template -- node path/to/google-workspace-mcp.js
```

Once the server is registered and tested, use the app for co-work and review. Do not assume the app should be configured first just because it feels more approachable.

## Claude Code CLI

For a local machine, start with `gws` on `PATH` and let Claude use the shell first.

Claude Code CLI also exposes the more explicit MCP path:

```bash
claude mcp add googleWorkspace -- op run --env-file=.env.template -- node path/to/google-workspace-mcp.js
```

Or for an HTTP MCP endpoint:

```bash
claude mcp add --transport http googleWorkspace https://your-google-mcp.example.com/mcp
```

Keep verification simple:

1. Read from Drive.
2. Read from Docs or Calendar.
3. Only then allow writes such as drafting or document creation.

## Grok Build

Use the same shared `gws` foundation first. Then, when you need MCP:

```bash
grok mcp add googleWorkspace -- op run --env-file=.env.template -- node path/to/server.js
```

Install the CLI from [`../tool-usages/grok-build-local-workspace.md`](../tool-usages/grok-build-local-workspace.md) before debugging auth.

## Recommended Order

1. [`gws-cli-machine-setup.md`](gws-cli-machine-setup.md) for the shared local Google Workspace foundation
2. Antigravity CLI (`agy`) when Google Workspace is your main daily surface
3. Antigravity App for a more visual Google-side workflow
4. Codex, Claude Code, or Grok Build when Google must be one tool among several governed integrations
5. MCP when you need a more managed, reusable transport layer than local shell usage

## Related Guides

- [`../tool-usages/agentic-local-workspaces.md`](../tool-usages/agentic-local-workspaces.md)
- [`gws-cli-machine-setup.md`](gws-cli-machine-setup.md)
- [`../tool-usages/google-local-workspace.md`](../tool-usages/google-local-workspace.md)
- [`../tool-usages/claude-code-local-workspace.md`](../tool-usages/claude-code-local-workspace.md)
- [`../tool-usages/openai-codex-local-workspace.md`](../tool-usages/openai-codex-local-workspace.md)
- [`../tool-usages/grok-build-local-workspace.md`](../tool-usages/grok-build-local-workspace.md)
- [`google-workspace.md`](google-workspace.md)
