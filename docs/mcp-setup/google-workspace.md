# Google Workspace MCP Setup

> **Before 1 February 2027**
>
> From 1 February 2027, Google requires external AI agents to use Google's own Workspace MCP servers or the official Workspace CLI (`gwscli`) to access Gmail, Calendar, Drive and other Workspace data, instead of calling the Workspace REST APIs directly ([announcement](https://workspaceupdates.googleblog.com/2026/11/mcp-servers-cli-standardized-usage-tiers-now-available.html)). The [Workspace AI Tools Addendum](https://workspace.google.com/terms/ai-tools/) takes effect on the same date. NoéMI's recommended setup uses that path, so your agents stay within Google's policy and your admins keep control through Workspace admin settings.
>
> Google does not require this for [internal agentic use](https://developers.google.com/workspace/guides/quota-usage-tiers), where an organization's own project serves only its own users. We recommend the same path there too, because it gives admins one place to review and block agent access.

This guide covers two ways to give an agent Google Workspace access over MCP:

1. **Default:** the MCP servers that Google hosts.
2. **Option:** the **generic Google Workspace MCP server pattern**, for builders running a custom or self-hosted Google integration that expects `GOOGLE_*` environment variables. Read [the conditions](#custom-or-self-hosted-server) first.

It is **not** the primary setup guide for:

- Antigravity CLI (`agy`) with Workspace plugins or `gws`
- n8n Google Workspace nodes

Use these guides for those paths:

- [`google-workspace-agentic-clients.md`](google-workspace-agentic-clients.md) for client-by-client setup, including `gwscli`
- [`../tool-usages/gemini-workspace-quickstart.md`](../tool-usages/gemini-workspace-quickstart.md)
- [`../examples/n8n-google-workspace-quickstart.md`](../examples/n8n-google-workspace-quickstart.md)
- [`google-n8n-credential-matrix.md`](google-n8n-credential-matrix.md)

## Default Path: Google-Hosted MCP Servers

Google runs one remote MCP server per product. There is no server for you to install or patch. Enable only the products the agent needs.

| Product | Endpoint | Scopes to start with (read-only) |
|---------|----------|----------------------------------|
| Gmail | `https://gmailmcp.googleapis.com/mcp/v1` | `gmail.readonly` |
| Calendar | `https://calendarmcp.googleapis.com/mcp/v1` | `calendar.calendarlist.readonly`, `calendar.events.readonly` |
| Drive | `https://drivemcp.googleapis.com/mcp/v1` | `drive.readonly` |
| Docs | `https://docsmcp.googleapis.com/mcp/v1` | `documents.readonly`, `drive.readonly` |
| Sheets | `https://sheetsmcp.googleapis.com/mcp/v1` | `spreadsheets.readonly`, `drive.readonly` |
| Slides | `https://slidesmcp.googleapis.com/mcp/v1` | `presentations.readonly`, `drive.readonly` |
| Chat | `https://chatmcp.googleapis.com/mcp/v1` | `chat.spaces.readonly`, `chat.messages.readonly` |
| Tasks | `https://tasksmcp.googleapis.com/mcp/v1` | `tasks.readonly` |

Each scope is prefixed with `https://www.googleapis.com/auth/`. Google's [configuration page](https://developers.google.com/workspace/guides/configure-mcp-servers) lists the scopes for write tools. The servers use Streamable HTTP and OAuth 2.0.

### Setup Checklist

1. **Enable the services.** In your Google Cloud project, enable the MCP service and the product API for each product. For Gmail and Calendar:
   ```bash
   gcloud services enable gmailmcp.googleapis.com gmail.googleapis.com \
     calendarmcp.googleapis.com calendar-json.googleapis.com \
     --project=PROJECT_ID
   ```
2. **Configure the consent screen.** In **Google Auth Platform**, choose the **Internal** audience if your organization has Google Workspace. Add only the scopes you need.
3. **Create a dedicated OAuth client for the agent.** Select **Use this client for an AI-powered agent** (Google's announcement calls this setting [`is_agentic`](https://workspaceupdates.googleblog.com/2026/11/mcp-servers-cli-standardized-usage-tiers-now-available.html)). Without it, the servers reject the client with a generic invalid token error. If an existing client also serves non-agent features, leave that one alone and create a separate client.
4. **Store the client ID and client secret in your vault.** Google's OAuth server does not support Dynamic Client Registration, so each MCP client needs both values.
5. **Stay on the Standard tier** at first. It is the default and needs no billing account.
6. **Connect one client** by following [`google-workspace-agentic-clients.md`](google-workspace-agentic-clients.md).
7. **Validate one low-risk read first**, such as listing today's calendar events. Listing a server's tools works without sign-in, so a "connected" status alone does not prove that access works.
8. **Screen untrusted content.** Emails and shared documents can carry hidden instructions. Google requires you to screen prompts and responses, with Model Armor or a documented solution of your own ([security configuration](https://developers.google.com/workspace/guides/configure-mcp-security)). See also the [Guardian documentation](../agents/guardian/README.md).

### Approvals

Google's servers ask the user to approve sensitive actions, such as sending an email, through MCP form elicitation. If your MCP client does not support form elicitation, use the `/mcp/v1self` endpoint instead of `/mcp/v1`. It leaves out the tools that need approval under the default policy.

### Quotas

The Standard tier allows 5,000 requests per day, per project, per product, at no cost, and throttles requests above that. Some tools count as several requests: Gmail `search_threads` and `list_drafts` count as 10 each, so a project that only searches Gmail reaches the limit after 500 searches ([multi-request tools](https://developers.google.com/workspace/guides/quota-pricing#mcp-request-multipliers)). Billing for the higher Scaled tier starts on 1 April 2027 ([tiers and dates](https://developers.google.com/workspace/guides/quota-usage-tiers)).

### Data Retention

The [addendum](https://workspace.google.com/terms/ai-tools/) limits how long an agent may keep some of the data it retrieves (30 days for what it calls Google Technical Information) and prohibits scraping and model training. Check it before you add agent memory, indexing or long-lived logs.

## Custom Or Self-Hosted Server

Use a custom server only when the Google-hosted servers do not cover a tool you need. From 1 February 2027:

- For external agents, the custom server must itself go through the Google-hosted MCP servers or `gwscli`. A server that calls the Workspace REST APIs directly for an external agent is out of policy, and Google limits it to Standard tier quotas.
- Direct REST access remains available for internal agentic use. The addendum ties its exemption to a Google Workspace administrator certifying the project under the [internal-use exception](https://developers.google.com/workspace/guides/quota-usage-tiers), so record who did that and when.

The rest of this section describes the credentials for such a server.

### Prerequisites

- A Google Cloud project with the relevant APIs enabled (Gmail API, Calendar API, Drive API, etc.)
- A Google Workspace domain (for Admin MCP) or personal Google account
- OAuth 2.0 credentials (Desktop or Web application type) or a service account. If the server passes user sign-in through to the Google-hosted MCP servers, the client needs the **Use this client for an AI-powered agent** setting. Service accounts do not have this setting; domain-wide delegation governs them.

### Authentication

#### Option A: OAuth 2.0 (Interactive Users)

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth 2.0 Client ID**.
2. Download the credentials JSON file.
3. Store the client ID and client secret in your vault:
   ```bash
   op item create --category=login \
     --title="Google MCP OAuth" \
     --field="client_id=YOUR_CLIENT_ID" \
     --field="client_secret=YOUR_CLIENT_SECRET"
   ```
4. Reference in your environment:
   ```
   GOOGLE_CLIENT_ID=op://Vault/Google MCP OAuth/client_id
   GOOGLE_CLIENT_SECRET=op://Vault/Google MCP OAuth/client_secret
   ```

#### Option B: Service Account (Automated Agents)

1. Create a service account in Google Cloud Console.
2. Enable **domain-wide delegation** if agents need to act on behalf of users.
3. Download the service account JSON key.
4. Store the key file path in your vault — never commit the JSON key to the repo.
   ```
   GOOGLE_SERVICE_ACCOUNT_KEY=op://Vault/Google SA Key/credential
   ```

### Connection

Custom servers that follow this pattern expect these environment variables (injected at runtime):

| Variable | Description |
|----------|-------------|
| `GOOGLE_CLIENT_ID` | OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret |
| `GOOGLE_REFRESH_TOKEN` | Persistent refresh token (after initial OAuth consent) |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | Path to service account JSON (if using SA auth) |

Scopes are configured per MCP. Enable only the scopes each agent needs (principle of least privilege):

- Gmail: `https://www.googleapis.com/auth/gmail.modify`
- Calendar: `https://www.googleapis.com/auth/calendar`
- Drive: `https://www.googleapis.com/auth/drive`
- Admin: `https://www.googleapis.com/auth/admin.directory.user.readonly`

## Error Handling

| Error | Cause | Resolution |
|-------|-------|------------|
| `401 Unauthorized` | Token expired or revoked | Re-run OAuth flow or refresh the service account key |
| Invalid token error from a Google-hosted server | The OAuth client is not marked as an agent client | Select **Use this client for an AI-powered agent**, or create a new client with it |
| Sign-in stalls | The MCP client expects Dynamic Client Registration | Configure the OAuth client ID and client secret explicitly |
| `403 Forbidden` | Missing API scope or API not enabled | Enable the API in Cloud Console; check granted scopes |
| `429 Too Many Requests` | Rate limit exceeded | Implement exponential backoff; check per-API quotas and the [Standard tier limit](#quotas) |
| `404 Not Found` | Resource deleted or wrong ID | Validate resource IDs before operations |

## Verifying A Custom Server

```bash
# Test that credentials are injected correctly
op run --env-file=.env.template -- node -e "
  console.log('Client ID:', process.env.GOOGLE_CLIENT_ID ? 'set' : 'MISSING');
  console.log('Client Secret:', process.env.GOOGLE_CLIENT_SECRET ? 'set' : 'MISSING');
  console.log('Refresh Token:', process.env.GOOGLE_REFRESH_TOKEN ? 'set' : 'MISSING');
"
```

After env injection is confirmed, start your chosen Google Workspace MCP server with those variables and validate one low-risk read operation first.
