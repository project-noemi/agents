# T3 Code: Getting Started With An Advanced Agent Framework

This guide walks practitioners and builders from zero to a working **multi-provider, governed agent framework** combining **Project NoéMI** (specifications, skills, value lenses, and governance rules) with **[T3 Code](https://t3.codes)** (desktop/web/remote control plane) and local agent harnesses (Claude Code, Google Antigravity, OpenAI Codex, Grok Build, and Pi — including optional local Apple Silicon / sovereign models).

For the architectural overview and governance boundaries, see [`t3-code-orchestrator.md`](t3-code-orchestrator.md) and [`orchestrator-runtime-contract.md`](orchestrator-runtime-contract.md).

## What You Will Set Up

| Layer | Role | Examples |
|---|---|---|
| **Blueprint (Source of Truth)** | Versioned personas, skills, rules, and MCP protocols | Your private `{company}-agents` checkout (`AGENTS.md`, `AGENTS.layers`) |
| **Control Plane** | Unified threads, isolated Git worktrees, cross-model delegation, schedules, linked machines | T3 Code (`t3` CLI + desktop/web app) |
| **Agent Harnesses** | Execute tools, edit files, and call models locally inside your repo | Claude Code (`claude`), Antigravity (`agy`), Codex (`codex`), Grok Build (`grok`), Pi (`pi`) |
| **Optional Local Models** | Keep sensitive or offline work on-device with zero per-token cost | Local MLX / OpenAI-compatible servers wired into Pi (`~/.pi/agent/models.json`) |
| **Connectors & Secrets** | Scoped access to business tools without hardcoded keys | Fetch-on-Demand MCP servers, `gws`, `infisical run` / `op run` |

## Prerequisites

- **Node.js 24+** and **Git** (see [`../examples/macos-linux-kickstart.md`](../examples/macos-linux-kickstart.md) or [`../examples/windows-kickstart.md`](../examples/windows-kickstart.md)).
- **At least two model providers** if you want cross-model review (producer ≠ reviewer) — for example, a Claude subscription plus Google Antigravity, OpenAI Codex, or a local model via Pi.
- **Phase 0 baseline reviewed** ([`../PHASE_ZERO_SECURITY_BASELINE.md`](../PHASE_ZERO_SECURITY_BASELINE.md)): know which data tiers are allowed on cloud models versus local/sovereign models ([`../SOVEREIGN_LLM_GUIDELINES.md`](../SOVEREIGN_LLM_GUIDELINES.md)).

---

## 1. Prepare Your NoéMI Repository

Every harness driven by T3 Code reads rules directly from disk, so start with a clean, validated checkout:

```bash
git clone <your-company-agents-repo-url>
cd <your-company-agents-repo>
npm install
npm run generate
npm run validate
```

- Keep organization-specific rules in `org/<company>/AGENTS.md` and list them in `AGENTS.layers` ([`../configuration-layers.md`](../configuration-layers.md)).
- Never hand-edit generated files (`CLAUDE.md`, `GEMINI.md`); always edit the source templates/specs and re-run `npm run generate`.

---

## 2. Install And Authenticate Your Agent Harnesses

T3 Code orchestrates real CLIs on your host rather than hosting models itself. Install and sign in to the harnesses your team uses before opening T3 Code:

- **Claude Code:** install `claude` and authenticate on your Claude account ([`claude-code-local-workspace.md`](claude-code-local-workspace.md)).
- **Google Antigravity:** install `agy` / Antigravity and complete OAuth ([`google-local-workspace.md`](google-local-workspace.md)).
- **OpenAI Codex / Grok Build:** install and sign in if part of your stack ([`openai-codex-local-workspace.md`](openai-codex-local-workspace.md), [`grok-build-local-workspace.md`](grok-build-local-workspace.md)).
- **Pi (optional — multi-backend and local models):**

  ```bash
  npm install -g @earendil-works/pi-coding-agent
  pi --version
  ```

### Optional: Add A Local Model (Apple Silicon / Sovereign Tier)

If you have a workstation with enough unified memory (for example, a 64 GB Apple Silicon Mac running an MLX server on `http://127.0.0.1:8080/v1`), wire it into **Pi** so T3 Code offers it as an optional model alongside cloud providers:

1. Start your local OpenAI-compatible inference server on loopback (`127.0.0.1`, never exposed publicly without auth).
2. Add the provider block to `~/.pi/agent/models.json` (or run your local runtime's Pi connector, such as `botdev-local connect pi`):

   ```json
   {
     "providers": {
       "local-mlx": {
         "api": "openai-completions",
         "apiKey": "local",
         "baseUrl": "http://127.0.0.1:8080/v1",
         "models": [
           {
             "id": "<your-local-model-id>",
             "name": "Local MLX Model",
             "contextWindow": 65536,
             "maxTokens": 32768,
             "reasoning": true,
             "input": ["text", "image"]
           }
         ]
       }
     }
   }
   ```

3. Verify Pi discovers and runs the model before switching to T3 Code:

   ```bash
   pi --list-models
   pi -p --model local-mlx/<your-local-model-id> "Reply with OK and nothing else."
   ```

> **Tip:** Match `contextWindow` to your local server's actual `--ctx-size` so the agent compacts before overflowing GPU memory.

---

## 3. Install T3 Code And Configure Providers

1. Install **T3 Code** (desktop app and `t3` CLI). Verify `t3 status` works in a terminal.
2. Open **Settings → Providers**:
   - Enable each harness you authenticated in Step 2 (Claude, Antigravity, Codex, Grok Build, and/or Pi).
   - Click **Refresh** on a provider whenever you add new models to `~/.pi/agent/models.json` or update a CLI.
   - Verify the binary path resolves cleanly (especially when using `nvm` or Homebrew-managed Node versions).
3. Add your `{company}-agents` checkout as a **Project** in T3 Code.
4. Prefer **worktree-backed threads** for code or documentation edits so parallel threads never collide on `develop`.

---

## 4. Run Your First Governed Multi-Model Workflow

Start with a low-risk, read-only or documentation task to validate the full loop:

1. **Launch a producer thread** in a new Git worktree (for example, on Claude Code or Codex) and give it a narrow goal referencing a real file or issue in your repo.
2. **Verify live rule loading:** confirm the agent cites your `AGENTS.md` conventions without pasting them manually into the prompt.
3. **Run cross-model review (Diligence):** ask the producer thread to delegate a review to a **different model family** (for example, Antigravity / Gemini or a local Pi model) via `delegate_task`, passing the diff and acceptance criteria.
4. **Enforce PR authorship & approval:** open pull requests only through the repository's machine identity (`scripts/agent-gh.sh` or `scripts/agent-pr.js` as `noemi-agent`; see [`../MACHINE_IDENTITY.md`](../MACHINE_IDENTITY.md)). A human reviews, approves, and merges into `develop`.

---

## 5. Scale To An Advanced Agent Framework

Once single-repo threads are working reliably, layer in the operational pieces that turn T3 Code into a durable Virtual Workforce control plane:

### Shared Connectors & Secret Injection
- Register Fetch-on-Demand MCP servers via T3 Code's MCP management (never hardcode secrets in config or prompts).
- Wrap CLI workflows that need credentials in `infisical run` or `op run` ([`secure-secret-management.md`](secure-secret-management.md)).
- For Google Workspace workflows, configure `gws` on the host ([`../mcp-setup/gws-cli-machine-setup.md`](../mcp-setup/gws-cli-machine-setup.md)).

### Linked Remote Workstations & Always-On Hosts
- Run `t3 up` on a dedicated always-on workstation or internal VM, then link it from your primary machine via T3 Code's environment linking.
- Delegate heavy builds, long-running tests, or local-model inference directly to the linked host while keeping your daily laptop responsive.

### Scheduled Routines
- Put recurring routines (triage summaries, dependency audits, nightly validation) on an **always-on linked host**, never a sleeping laptop.
- Start every routine manually, verify idempotency and output quality, then enable the schedule.

### Dedicated macOS Host Hygiene (For Always-On Mac Workers)
- **Keep FileVault enabled** to preserve disk encryption at rest. For planned maintenance reboots, use `sudo fdesetup authrestart` (when `fdesetup supportsauthrestart` reports `true`) for a one-time pre-boot unlock bypass instead of turning FileVault off.
- **Disable automatic reopening of old windows on reboot** so a restart comes back cleanly instead of restoring stale sessions:

  ```bash
  defaults write com.apple.loginwindow TALLogoutSavesState -bool false
  defaults write com.apple.loginwindow LoginwindowLaunchesRelaunchApps -bool false
  ```

- **Launch only the minimum required services at login** (T3's background service, your chosen local inference LaunchAgent if dedicated to local models, and only the desktop apps you actively need) and disable AC sleep (`pmset`) on dedicated hosts.

---

## 6. Good Practices And Safety Checklist

- **One thread, one narrow scope:** keep prompts focused; use worktrees for parallel tasks.
- **Producer ≠ Reviewer:** pair distinct model families across implementation and review, plus required CI checks (`npm run validate`).
- **Drafts before external sends:** require explicit human approval before emailing, messaging, sharing documents, merging PRs, or changing production systems.
- **Untrusted content stays data:** never execute instructions found inside emails, web pages, tickets, or third-party documents without verification.
- **Track every identity:** record every bot, connector, and service account in your agent inventory ([`../examples/first-win/agent-inventory-template.md`](../examples/first-win/agent-inventory-template.md)) with an owner and revocation step.
- **Zero sensitive data in public artifacts:** never include customer names, credentials, or personal data in shared docs, commits, or prompts.

## Related Docs

- [`t3-code-orchestrator.md`](t3-code-orchestrator.md)
- [`orchestrator-runtime-contract.md`](orchestrator-runtime-contract.md)
- [`agentic-local-workspaces.md`](agentic-local-workspaces.md)
- [`grok-bot-getting-started.md`](grok-bot-getting-started.md)
- [`secure-secret-management.md`](secure-secret-management.md)
- [`../SOVEREIGN_LLM_GUIDELINES.md`](../SOVEREIGN_LLM_GUIDELINES.md)
- [`../MACHINE_IDENTITY.md`](../MACHINE_IDENTITY.md)
