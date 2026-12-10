# Templates

This directory groups the repository's generated context templates and other supporting infrastructure templates below the repo root.

Project NoeMI keeps the final generated outputs at the top level:

- `GEMINI.md`
- `CLAUDE.md`

Those stay in the root because local agentic clients consume them directly.
Each is a generated `@AGENTS.md` pointer (Decision [2026-09-22-0001]); catalogs are not injected.

The source templates live here instead so the repo root stays focused on:

- the public entry docs
- the generated context outputs
- the active MCP config
- the core governance contract in `AGENTS.md`

## Current Template Areas

- `context/` — base templates for generated orchestrator context files
- `headless-agent-home/` — loop-owned Grok Build and Claude Code profiles for runs with no person at the terminal (Decision [2026-09-27-0001])
- `capability-config/` — a tracked default, a deployment overlay and a JSON Schema for switching agents, channels and business units from a settings file ([Capability Configuration That Only Subtracts](../docs/architecture/capability-configuration.md))
- `project-knowledge/` — decision record, decisions index, requirements, clarifications and go-live tracker for a product repository, plus a routing paragraph for its `AGENTS.md` ([Project Knowledge Records](../docs/governance/project-knowledge.md))

The canonical agent specification template remains in [`docs/AGENT_TEMPLATE.md`](../docs/AGENT_TEMPLATE.md), because it is primarily a human-facing authoring guide rather than generator infrastructure.
