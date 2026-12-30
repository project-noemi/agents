# Google Workspace For Agentic Clients

> **Before 1 February 2027**
>
> From 1 February 2027, Google requires external AI agents to use Google's own Workspace MCP servers or the official Workspace CLI (`gwscli`) to access Gmail, Calendar, Drive and other Workspace data, instead of calling the Workspace REST APIs directly ([announcement](https://workspaceupdates.googleblog.com/2026/11/mcp-servers-cli-standardized-usage-tiers-now-available.html)). The [Workspace AI Tools Addendum](https://workspace.google.com/terms/ai-tools/) takes effect on the same date. NoéMI's recommended setup uses that path, so your agents stay within Google's policy and your admins keep control through Workspace admin settings.
>
> Google does not require this for [internal agentic use](https://developers.google.com/workspace/guides/quota-usage-tiers), where an organization's own project serves only its own users. We recommend the same path there too, because it gives admins one place to review and block agent access.

This guide explains how to connect Google Workspace to the main local agentic clients used in Project NoeMI:

- Antigravity CLI (`agy`, Google's successor to Gemini CLI)
- Antigravity App and IDE extensions
- OpenAI Codex
- Claude app (claude.ai and Claude Desktop)
- Claude Code app
- Claude Code CLI
- Grok Build (`grok`)

The important point is that **Google Workspace does not look the same in every client**.

Use one of two default paths:

- **`gwscli`**, Google's official Workspace CLI, when one person works on one machine. It calls the Google-hosted MCP servers for you, and every local client can share it.
- **The Google-hosted MCP servers**, when you want the client itself to manage the connection.

Both need an OAuth client with **Use this client for an AI-powered agent** selected (Google's `is_agentic` setting). Create it with the [setup checklist](google-workspace.md#setup-checklist). Google's own instructions are on its [MCP configuration page](https://developers.google.com/workspace/guides/configure-mcp-servers).

## Shared Local Foundation: `gwscli`

For a personal desktop or laptop, the simplest stable foundation is one CLI that Antigravity, Claude Code, Codex and Grok Build all use. This avoids making a beginner debug several Google sign-ins at once.

1. **Install it** (Node.js 22 or later; Google's [CLI page](https://developers.google.com/workspace/guides/workspace-cli) has other install methods):
   ```bash
   npm install -g @googleworkspace/gwscli
   gwscli version
   ```
2. **Create an OAuth client** of type **Desktop app** with **Use this client for an AI-powered agent** selected, and download its JSON file. Keep that file out of any repository.
3. **Register the client and sign in read-only:**
   ```bash
   gwscli auth setup --oauth_client_file=/path/to/client_secret.json
   gwscli auth login drive --bundle=readonly
   ```
4. **Prove one read-only command:**
   ```bash
   gwscli drive list_recent_files
   ```
5. **Let your client use the same CLI** through its shell. A good first prompt: *"Use `gwscli` to list my recent Drive files. Do not make any changes."*

Two things to know before you add write access:

- An agent that shares your shell can answer `gwscli`'s confirmation prompts itself. Rely on narrow scopes and Workspace admin policy, not on the prompts.
- `gwscli` sends usage telemetry to Google by default. Turn it off with `gwscli logging off`.

### If You Already Use `gws`

`gws` (the [`googleworkspace/cli`](https://github.com/googleworkspace/cli) project) is a different tool. It is a community project, it builds its commands from Google's REST APIs, and Google encourages its users to move to `gwscli`. Do not use it for external agents after 1 February 2027. [`gws-cli-machine-setup.md`](gws-cli-machine-setup.md) remains for existing installations and for APIs that `gwscli` does not cover.

## Fast Decision Rule

| Client | Preferred Path | Why |
|------|----------------|-----|
| Antigravity CLI (`agy`) | `gwscli` on the local machine; Google-hosted MCP servers for direct access | Google documents both for Antigravity |
| Antigravity App | Shares `~/.gemini/config/` and `.agents/` with `agy` | Treat `agy` as the setup anchor; note that cloud Remote Agents on Workspace work accounts cannot use OAuth Workspace plugins |
| OpenAI Codex | `gwscli` first; Google-hosted MCP servers when you need a managed transport layer | Beginner-friendly first, then team-grade if needed |
| Claude app | Google-hosted MCP servers as custom connectors | Google documents this path; the app does not need a local CLI |
| Claude Code | `gwscli` first; Google-hosted MCP servers when you need explicit transport control | Keeps the first setup simpler |
| Grok Build | `gwscli` first | Same shared foundation as Codex and Claude Code; install the CLI from [`../tool-usages/grok-build-local-workspace.md`](../tool-usages/grok-build-local-workspace.md) |

## Shared Security Rule

Do not paste Google OAuth secrets or refresh tokens into saved client config.

If the Google connection depends on a custom MCP server, first check that it meets [the conditions for custom servers](google-workspace.md#custom-or-self-hosted-server). Then register the **wrapper command**, not the secret itself.

Safe pattern:

```bash
op run --env-file=.env.template -- node path/to/google-workspace-mcp.js
```

Unsafe pattern:

- storing `GOOGLE_CLIENT_SECRET` directly in a local config file
- hardcoding bearer tokens in headers that get saved to disk

## Antigravity CLI (`agy`)

Start with [`gwscli`](#shared-local-foundation-gwscli) and launch `agy` in the same terminal.

To connect a Google-hosted MCP server directly:

1. Create an OAuth client of type **Web application** with the redirect URI `https://antigravity.google/oauth-callback` and **Use this client for an AI-powered agent** selected.
2. Add the server to `~/.gemini/config/mcp_config.json`:
   ```json
   {
     "mcpServers": {
       "calendar": {
         "serverUrl": "https://calendarmcp.googleapis.com/mcp/v1",
         "oauth": {
           "clientId": "OAUTH_CLIENT_ID",
           "clientSecret": "OAUTH_CLIENT_SECRET"
         }
       }
     }
   }
   ```
3. Run `/mcp` inside `agy`, select the server and choose **Authenticate**.

**This file holds the client secret in plain text.** That is the setup Google documents, and it conflicts with the rule above. Prefer `gwscli` for that reason. If you do use this path, keep the secret only in the user-level file, restrict it with `chmod 600`, and never put it in `.agents/mcp_config.json` inside a repository.

The older Workspace plugin (`gemini-cli-extensions/workspace`) is not one of the two paths Google names. Before you keep using it after 1 February 2027, confirm that your version goes through the Google-hosted MCP servers.

If you need a **custom** Google Workspace MCP server, add it with the Fetch-on-Demand wrapper command:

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
3. Reuse the same `gwscli` and `mcp_config.json` discipline when working in the Antigravity App.

For cloud execution, see [`../tool-usages/antigravity-remote-agents.md`](../tool-usages/antigravity-remote-agents.md) (on Workspace work accounts, Remote Agents do not support OAuth Gmail/Drive/Calendar plugins).

## OpenAI Codex

Start with [`gwscli`](#shared-local-foundation-gwscli) on `PATH` and let Codex use the shell.

When you need a managed transport, Codex can register a Google-hosted server with a pre-registered OAuth client. Run `codex mcp add --help` for the current `--oauth-client-id` and `--oauth-client-secret` options, and check where your version stores the secret before you pass one:

```bash
codex mcp add googleCalendar --url https://calendarmcp.googleapis.com/mcp/v1 --oauth-client-id OAUTH_CLIENT_ID
```

For a custom server:

```bash
codex mcp add googleWorkspace -- op run --env-file=.env.template -- node path/to/google-workspace-mcp.js
```

Validate with a low-risk read first:

- list a Drive file
- read a document title
- inspect calendar availability without writing changes

## Claude App

Add each Google-hosted server as a custom connector. This needs a Claude Pro, Max, Team or Enterprise plan.

1. Create an OAuth client of type **Web application** with the redirect URI `https://claude.ai/api/mcp/auth_callback` and **Use this client for an AI-powered agent** selected.
2. In Claude, open **Settings > Connectors** and choose **Add custom connector**.
3. Enter the server URL, for example `https://calendarmcp.googleapis.com/mcp/v1`.
4. Under **Advanced settings**, enter the OAuth client ID and client secret.
5. Connect, and grant only the read-only scopes at first.

## Claude Code (App And CLI)

Start with [`gwscli`](#shared-local-foundation-gwscli) on `PATH` and let Claude Code use the shell.

To register a Google-hosted server instead, create an OAuth client of type **Web application** with the redirect URI `http://localhost:8080/callback` and **Use this client for an AI-powered agent** selected. Then run:

```bash
claude mcp add --transport http --client-id OAUTH_CLIENT_ID --client-secret --callback-port 8080 googleCalendar https://calendarmcp.googleapis.com/mcp/v1
```

`--client-secret` takes no value: Claude Code prompts for the secret, so it does not end up in your shell history. Run `/mcp` in a session to sign in.

For a custom server:

```bash
claude mcp add googleWorkspace -- op run --env-file=.env.template -- node path/to/google-workspace-mcp.js
```

Keep verification simple:

1. Read from Drive.
2. Read from Docs or Calendar.
3. Only then allow writes such as drafting or document creation.

## Grok Build

Use the same [`gwscli`](#shared-local-foundation-gwscli) foundation. Install Grok Build from [`../tool-usages/grok-build-local-workspace.md`](../tool-usages/grok-build-local-workspace.md) before debugging Google sign-in.

For a custom server:

```bash
grok mcp add googleWorkspace -- op run --env-file=.env.template -- node path/to/google-workspace-mcp.js
```

## Recommended Order

1. `gwscli` for the shared local Google Workspace foundation
2. Google-hosted MCP servers when you need a more managed, reusable transport layer than local shell usage
3. A custom MCP server only for tools that neither covers, under [the conditions for custom servers](google-workspace.md#custom-or-self-hosted-server)

## Related Guides

- [`../tool-usages/agentic-local-workspaces.md`](../tool-usages/agentic-local-workspaces.md)
- [`gws-cli-machine-setup.md`](gws-cli-machine-setup.md)
- [`../tool-usages/google-local-workspace.md`](../tool-usages/google-local-workspace.md)
- [`../tool-usages/claude-code-local-workspace.md`](../tool-usages/claude-code-local-workspace.md)
- [`../tool-usages/openai-codex-local-workspace.md`](../tool-usages/openai-codex-local-workspace.md)
- [`../tool-usages/grok-build-local-workspace.md`](../tool-usages/grok-build-local-workspace.md)
- [`google-workspace.md`](google-workspace.md)
