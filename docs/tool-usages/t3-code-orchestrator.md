# T3 Code — Multi-Provider Agent Control Plane

[T3 Code](https://t3.codes) is a bring-your-own-subscription control plane that drives real local agent harnesses — **Claude Code**, **Google Antigravity** (`agy` / ACP), **OpenAI Codex**, and **Grok Build** — against a local checkout of your repository from one desktop, web, or mobile interface.

It does not host its own model and does not replace this repository as the source of truth. Instead, it gives teams with existing subscriptions (for example Claude Team plus Google Workspace / Antigravity) one governed workspace for running, delegating, and scheduling agents that follow `AGENTS.md` directly from disk.

## Why T3 Code Fits Project NoéMI

- **Live repository rules on every run:** each underlying harness runs directly inside the local checkout (or an isolated Git worktree), so Claude Code loads `CLAUDE.md` → `AGENTS.md` + layers natively, Antigravity loads `AGENTS.md` and `GEMINI.md` natively, and Codex/Grok follow `AGENTS.md`'s layer-reading mandate. Rules are never stale copies pasted into a web UI.
- **Cross-model Diligence in one workspace:** a producer thread on one provider (for example Claude Code) can delegate review or verification to a different model family (for example Antigravity / Gemini or Codex) via `delegate_task`, reinforcing NoéMI's producer ≠ reviewer principle.
- **Isolated Git worktrees:** parallel threads and delegated tasks run in dedicated worktrees so concurrent edits do not collide on a shared working tree.
- **Scheduled routines:** recurring tasks run on an interval, at a fixed time, once, or from a webhook without adding a separate paid hosted-bot tier.
- **Linked remote machines:** T3 Code can link another machine (such as an always-on Linux VPS) so routines and long-running threads keep executing when a laptop is closed.

## What T3 Code Is Not

- **Not a first-party Anthropic or Google product:** it is a third-party control plane wrapping first-party CLIs and harnesses. Evaluate it under your organization's Phase 0 vendor/tooling policy before adopting it on client data.
- **Not a cloud VM by itself:** scheduled routines run only while the T3 host machine is powered on and online. Put recurring routines on an always-on host (a linked VPS or workstation), not a sleeping laptop.
- **Not a replacement for machine-identity PR authorship:** pull requests opened by agents driven through T3 Code must still go through `scripts/agent-gh.sh` (or `scripts/agent-pr.js`) as `noemi-agent`, never a human `gh` login.

## Recommended Setup With a NoéMI Repository

1. **Fork or clone your private `{company}-agents` repository** and configure your organization's layer in `org/<company>/AGENTS.md` plus `AGENTS.layers`, then run `npm run generate && npm run validate`. See [`../configuration-layers.md`](../configuration-layers.md).
2. **Authenticate each underlying harness** using the subscriptions you already have:
   - Claude Code (`claude`) on your Claude Team / Pro / Max seat
   - Antigravity (`agy` / Antigravity OAuth) on your Google or eligible Workspace account
   - OpenAI Codex (`codex`) or Grok Build (`grok`) if your team uses them
3. **Point T3 Code at the repository checkout** and keep parallel work in worktree-backed threads so `develop` stays clean.
4. **Add Google Workspace or business connectors via shared local tools:** install `gws` ([`../mcp-setup/gws-cli-machine-setup.md`](../mcp-setup/gws-cli-machine-setup.md)) or register Fetch-on-Demand MCP servers so every harness in T3 shares the same local substrate without hardcoded secrets.
5. **For always-on routines:** link a dedicated always-on machine (e.g., an internal VM or VPS) rather than relying on a laptop to stay awake.

## Governance And Safety Boundaries

T3 Code must satisfy [`orchestrator-runtime-contract.md`](orchestrator-runtime-contract.md):

- **Secrets:** resolve credentials at runtime with `infisical run`, `op run`, or `scripts/secret-inject.js`. Never paste API keys, tokens, or passwords into thread prompts.
- **PR authorship:** commit and open PRs only under `noemi-agent` (`docs/MACHINE_IDENTITY.md`). Humans review, approve, and merge into `develop`.
- **Approval gates:** require explicit human approval before sending external messages, merging PRs, mutating production infrastructure, or spending money.
- **Cross-model review:** pair different model families across production and review (e.g., Claude Code implementing, Antigravity / Gemini reviewing), in addition to the repository's required CI checks.

## Related Docs

- [`t3-code-getting-started.md`](t3-code-getting-started.md)
- [`agentic-local-workspaces.md`](agentic-local-workspaces.md)
- [`claude-code-local-workspace.md`](claude-code-local-workspace.md)
- [`google-local-workspace.md`](google-local-workspace.md)
- [`claude-duet.md`](claude-duet.md)
- [`antigravity-remote-agents.md`](antigravity-remote-agents.md)
- [`orchestrator-runtime-contract.md`](orchestrator-runtime-contract.md)
- [`../configuration-layers.md`](../configuration-layers.md)
- [`../MACHINE_IDENTITY.md`](../MACHINE_IDENTITY.md)
