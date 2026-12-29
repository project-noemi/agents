# Agentic Local Workspaces

Project NoeMI treats Antigravity CLI (`agy`), Claude Code, OpenAI Codex, and Grok Build as **local agentic workspaces**, not just coding tools.

They can absolutely write and review code, but that is only one slice of the job. In practice, Builders, Practitioners, and Accelerators also use them to:

- inspect repositories and operating environments
- normalize documents and operating procedures
- review prompts, workflows, and security boundaries
- run repeatable local automation
- connect governed MCP tools to business systems such as Google Workspace, Slack, GitHub, or Microsoft 365

## Why The CLI Matters

For NoeMI, the CLI is not a scary developer ritual. It is a chat surface that happens to sit closer to the machine.

That matters because the CLI is the layer that is easiest to:

- run under `infisical run` or `op run`
- version and document
- reproduce on another workstation
- use over SSH, WSL, or remote shells
- connect to local scripts, worktrees, and MCP servers

The visual surfaces are valuable, but the CLI is usually the most durable source of truth.

## NoeMI Taxonomy

- **Explorers** do not need deep CLI fluency. They mostly need to understand what these tools are and when to ask for help.
- **Builders / Practitioners** should get comfortable launching the CLI, approving actions, and running a few safe commands.
- **Accelerators** should be able to standardize local environments, secret-injection patterns, MCP setup, and repeatable workflows across teams.

## The Four Main Stacks

| Stack | CLI | Visual Surface | Best Fit | Main Tradeoff |
|------|-----|----------------|----------|---------------|
| Google | Antigravity CLI (`agy`, successor to Gemini CLI) | Antigravity App, IDE extensions, and [Remote Agents](antigravity-remote-agents.md) | Google-heavy local work, fast iteration, Workspace-first flows | Reads `AGENTS.md` and `GEMINI.md` natively; Remote Agents on Workspace work accounts cannot attach GitHub repos or OAuth Workspace plugins |
| Anthropic | Claude Code CLI | Claude Code app | Co-work, repository understanding, interactive editing, MCP-rich local work | Strong interactive experience, but teams still need discipline around repeatable CLI setup |
| OpenAI | Codex CLI | Codex app and IDE surfaces | Local agentic execution, reviews, worktrees, governed automation, OpenAI-native workflows | Powerful local/project controls, but setup is clearer for practitioners once the CLI basics click |
| xAI | Grok Build (`grok`) | Grok Build TUI | Local agentic execution with a first-party TUI, headless `-p` mode, skills, MCP, and worktrees | Browser sign-in is the default; this repo has no generated `GROK.md` (it reads `AGENTS.md` and `CLAUDE.md`) |

## Advantages Of CLI-First Builders

- easier SecretOps discipline
- easier to teach approval and sandbox habits
- simpler to automate
- fewer mysteries when something breaks
- easier to share exact working commands with a cohort or client

## Advantages Of The Visual Tools

- less intimidating at first contact
- easier multi-pane context for documents, code, and terminal output
- better for interactive co-work and inspection
- better for people who are still building confidence

## Disadvantages To Be Honest About

### CLI Friction

- the terminal can feel unfamiliar
- permission flags and config names can look technical
- users may fear they can "break everything" when they usually cannot

### Visual Tool Friction

- hidden state is harder to debug
- people can forget what was configured under the hood
- it is easier to drift away from reproducible team habits

## NoeMI Recommendation

For Builders, Practitioners, and Accelerators:

1. Learn the CLI first at a basic comfort level.
2. Use the visual surface as the friendlier cockpit.
3. Keep secret injection, MCP wiring, and reusable commands anchored in the CLI.

That gives you the best of both worlds: a less intimidating daily workspace and a more reliable operating foundation.

## Multi-Provider Control Planes And Always-On Surfaces

Beyond the four local stacks, three newer surfaces fit into the same NoéMI architecture without replacing the repository as the source of truth:

- **T3 Code** — a bring-your-own-subscription multi-provider control plane driving local Claude Code, Antigravity, Codex, and Grok Build harnesses against a repository checkout, with isolated Git worktrees, cross-provider delegation, and scheduled routines. See [`t3-code-orchestrator.md`](t3-code-orchestrator.md).
- **Claude Duet** — Anthropic's always-on cloud assistant (included in Pro, Max, Ultra, and Team) with scheduled routines, connected Workspace/Slack apps, and Claude Code handoffs. See [`claude-duet.md`](claude-duet.md).
- **Antigravity Remote Agents** — Google's cloud execution environments with automatic `AGENTS.md`/`GEMINI.md` loading, scheduled Automations, and `/swarm` parallel workers (subject to Workspace work-account eligibility limits). See [`antigravity-remote-agents.md`](antigravity-remote-agents.md).

## Hosted Personas Are A Different Surface

ChatGPT Custom GPTs, Gemini Gems, and Grok Custom Agents are **hosted** specialist personas. They do not replace the four local stacks above.

If the question is "does Grok have Gems?", start with [`grok-custom-agents.md`](grok-custom-agents.md). If the question is "how do I install the Grok CLI?", start with [`grok-build-local-workspace.md`](grok-build-local-workspace.md). Those are different products.
## Multi-Model Bridges

Some stacks stay inside one host workspace and call a peer model through a plugin:

- **Claude Code + Grok Build** — review, critique, and write-capable delegate via the xAI marketplace plugin. See [`grok-build-claude-code.md`](grok-build-claude-code.md).
- **Claude Code + Codex** — gpt-class bulk work and review gate. See [`openai-codex-local-workspace.md`](openai-codex-local-workspace.md) and the [Orchestrator](../agents/engineering/orchestrator/README.md).

These bridges do not replace the three primary stacks above; they deepen multi-model Diligence inside Claude Code.

## Where To Go Next

- [`google-local-workspace.md`](google-local-workspace.md)
- [`antigravity-remote-agents.md`](antigravity-remote-agents.md)
- [`claude-code-local-workspace.md`](claude-code-local-workspace.md)
- [`claude-duet.md`](claude-duet.md)
- [`openai-codex-local-workspace.md`](openai-codex-local-workspace.md)
- [`grok-build-local-workspace.md`](grok-build-local-workspace.md)
- [`grok-custom-agents.md`](grok-custom-agents.md)
- [`grok-build-claude-code.md`](grok-build-claude-code.md)
- [`t3-code-orchestrator.md`](t3-code-orchestrator.md)
- [`../agents/engineering/orchestrator/README.md`](../agents/engineering/orchestrator/README.md)
- [`../mcp-setup/google-workspace-agentic-clients.md`](../mcp-setup/google-workspace-agentic-clients.md)
- [`../mcp-setup/microsoft-365-agentic-clients.md`](../mcp-setup/microsoft-365-agentic-clients.md)
