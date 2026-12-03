# Global Mandates

These repository-wide mandates travel with the skill and bind regardless of
the host agent's own context. Load this file before executing the skill.

## 🔐 Secrets & Configuration

This project follows a "Fetch-on-Demand" architecture for security (Phase 0 Security). All sensitive credentials (API keys, database URLs, etc.) are stored exclusively in an encrypted SecretOps platform and are never written to disk or hardcoded in source code. The customer uses the store that matches the architecture they already run: Infisical, 1Password, Secret Manager on Google Cloud, or Azure Key Vault (Decision [2026-11-19-0001]). Examples in this repository call Infisical. That is one deployment, not a brand the customer must adopt. One scoped exception: an organization without a SecretOps platform may run the fleet AI reviewer in direct mode, with `AI_GW_API_TOKEN` and `REVIEWER_APP_PRIVATE_KEY` as GitHub Actions secrets passed by name to `.github/workflows/ai-review.yml`; vault mode wins whenever Infisical is configured (Decision [2026-10-22-0004]).

### Mandatory Security Rules

- NEVER ask the user for secrets in the chat interface. <!-- rule: secrets.no-ask-user -->


- NEVER hardcode actual secret values in any files, `.env` files, or logs. <!-- rule: secrets.no-hardcode -->


- ALWAYS use an Environment Injection CLI (`infisical run`, `op run`, or `node scripts/secret-inject.js` for Secret Manager and Azure Key Vault) to resolve credentials at runtime. <!-- rule: secrets.fetch-on-demand -->

## 🛡 Error Handling and Resilience

To ensure reliability and stability, agents and toolkit components must implement robust error handling patterns.

### Mandatory Directives
- **Graceful Degradation**: If an MCP tool or external API fails, the agent must explain the error clearly and attempt alternative strategies if available, rather than silently failing.
- **Exponential Backoff**: Implement exponential backoff retry logic for transient network errors or rate-limiting (429) responses. Use `scripts/resilience_helpers.js` as the canonical Node.js reference implementation.
- **Standardized Logging**: All technical errors must be logged to `stderr` to allow the orchestrator to capture and report execution failures accurately. Agent observability should leverage the `logging-mcp` protocol for unified access to Loki/Grafana and n8n webhook backends.
- **Internal Tool & Service Audit Logs**: All Node.js-based tools in `tools/` and reference services in `examples/` that perform automated ingestion, routing, or state mutation must emit a structured JSON Audit Log to `stderr` for every significant operational event, following the same lightweight shape as agent personas. Each record carries a `level`: `warn` when a guard refused something or something failed and a person should read it, `info` for everything else the tool reports doing, including anything that fires on every run. A stream where a clean run emits warnings cannot also be where a real refusal is noticed. `scripts/audit_logger.js` writes both levels.
