# NoéMI Architecture Blueprint — AI Workforce & Agents Library

> **Future-Proof Your Company Against AI, By Using AI**

**Start here**

1. Get one safe, read-only win in about 15 minutes. The first task is administrative: an inbox, a calendar, meeting minutes, or a short report. [macOS / Linux](docs/examples/macos-linux-kickstart.md) · [Windows](docs/examples/windows-kickstart.md) · [ChromeOS](docs/examples/chromeos-kickstart.md)
2. Secure the perimeter first. [Phase 0 Security Baseline](docs/PHASE_ZERO_SECURITY_BASELINE.md)
3. Plan your ramp onto the framework: the 40-hour NoéMI Accelerator. [AI Readiness at noemi.newpush.com](https://noemi.newpush.com)

**Safe by default**

* Read-only first. The kickstart above does not send, merge, or spend.
* Secrets are fetched on demand and are never stored in prompts. [Phase 0](docs/PHASE_ZERO_SECURITY_BASELINE.md)
* Agent actions use a separate machine identity. [Machine identity](docs/MACHINE_IDENTITY.md)
* A human approves every send, merge, and spend.
* The Guardian Layer watches the agents that do the work. [Project reference](docs/PROJECT_REFERENCE.md)

**Your AI work stays yours**

Agent specifications, skills and governance rules are plain files in a repository your organization owns. They use open, vendor-neutral standards governed by the Linux Foundation's [Agentic AI Foundation](https://www.linuxfoundation.org/press/agentic-ai-foundation-announces-four-new-projects-agent-skills-open-responses-openenv-and-opensandbox): the Model Context Protocol (MCP), AGENTS.md and Agent Skills (`SKILL.md`, see [`skills-dist/`](skills-dist/)). They move with you across models and tools. Independent research points the same way: Menlo Ventures' [2026: The State of Enterprise AI](https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/) finds that agents succeed where they have an organization's own procedural knowledge of how work gets done. In NoéMI, that knowledge is your intellectual property, and it stays in your repository rather than in one AI product's memory.

---

## What This Repository Contains

This repository is the open, auditable agent library of the NoéMI framework. Project NoéMI is an open agent framework that evolves at the pace of AI; your organization owns and deploys it. Your team's know-how lives in your own repository as open, portable files, so it moves with you between AI vendors. The 40-hour NoéMI Accelerator is the ramp onto the framework: hands-on hackathons in which teams build agents that take administrative work off their desks from the first weeks, with measured returns designed to pay for the workshops, and then extend them into innovation, sales and profitability, safely.

It provides a structured blueprint for building a **governed Virtual Workforce** using:

* 42 AI agent specifications across 11 domains (coding, communication, education, engineering, guardian, infrastructure, marketing, operations, product, productivity, strategy), listed in the generated [agent index](tests/fixtures/generated/agent-index.md)
* 25 skills — 24 markdown skills plus the model-fusion-consensus definition pack — covering classification, compliance, marketing, operations, orchestration, reporting, security, and verification
* 20 MCP protocol definitions for safe integration with Google Workspace (Drive, Docs, Sheets, Slides, Calendar, Gmail, Meet, Chat, Keep, Forms, Contacts, Admin), Slack, GitHub, n8n, IT Glue, Buffer, Typefully, web search, and unified logging (Loki/Grafana)

The public site's repository panel uses the same counter as [`scripts/update-agents-stats.mjs`](https://github.com/project-noemi/website/blob/main/scripts/update-agents-stats.mjs) in `project-noemi/website`. Checked on 2026-12-06 it shows 41 agents, 25 skills and 20 MCP protocols. Skills and MCP protocols match this repository: markdown files under `skills/` plus `skills/model-fusion-consensus/definition.json`, and the markdown files in `mcp-protocols/`. The panel counts one agent unit per specification file directly under `agents/<domain>/`, or one unit for a folder of variants, and it also counts `agents/guardian/jailbreak-monitor-agent.json`. The generated index lists every specification file, so Bolt's three language specs are three rows there and one unit on the panel: 42 files, minus the 2 extra Bolt variants, plus the JSON companion, is 41.
* Governance frameworks aligned with **Phase 0 Security**, **AI TRiSM** (a framework defined by Gartner®, Inc.), and the **4D AI Fluency Framework** (Delegation, Description, Discernment, Diligence)
* Value lenses and operating profiles that let teams tune agents to specific business contexts without forking the specs

These components are designed to move organizations from **unstructured, high-risk AI usage** to a **controlled, auditable, and scalable operating model**.

> This is not a runtime. It is the blueprint that orchestrators execute.

---

## How Organizations Use This Repository

Organizations typically **fork or copy this repository into a private environment**, then adapt it progressively as they implement AI agents within their own systems.

This enables them to:

* customize agents, workflows, and integrations for their specific business context
* protect internal logic and intellectual property
* move at their own pace without blocking on upstream changes

### GitHub Packages on a private clone

A copy of this repository still contains `.github/workflows/publish-gmail-ea.yml`. On your org that workflow pushes `ghcr.io/<your-org>/gmail-executive-assistant`. GitHub creates that package **private**. Keep it private for private agent work.

1. In the GitHub org: **Settings → Packages → Package creation**. Leave **Public** unchecked. **Private** stays available, so members can still publish packages only your org can pull.
2. Do not use a package's **Danger Zone → Change visibility → Public** unless that image is meant to be pulled without credentials. GitHub will not let you make that package private again.
3. The workflow does not change visibility. On `project-noemi` it requires an anonymous `docker manifest inspect` because the reference image is public. On any other owner it **fails** if that anonymous inspect succeeds, so a copied workflow cannot quietly ship a world-pullable image.

Details: [docs/UPSTREAM_SYNC.md](docs/UPSTREAM_SYNC.md#github-packages-on-a-private-clone). Decision [2026-10-05-0005].

In practice:

* teams start with a small number of agents and workflows
* validate them against real business use cases
* gradually extend the system with additional agents, skills, and integrations

### Layering your own rules on top of AGENTS.md

Keep `AGENTS.md` as the shared upstream baseline and put organization rules in **configuration layers**: an MSP/MSSP layer (`org/<msp>/AGENTS.md`), a customer layer (`org/<customer>/AGENTS.md`), and a gitignored `AGENTS.local.md`. They load in the order listed in a committed `AGENTS.layers` manifest, and later layers win. Upstream syncs never touch them. Layers may replace preference rules, but the core secrets and refusal rules can only be clarified or tightened: `npm run audit` fails any layer that tries to relax them, and agents ignore such text. The audit is not a runtime control, so keep secret scanning and pre-commit hooks in place. See [docs/configuration-layers.md](docs/configuration-layers.md) and the template [org/example/AGENTS.md](org/example/AGENTS.md).

---

### Staying Aligned with a Moving Architecture

Project NoéMI is not a static framework.
It evolves continuously as AI capabilities, tooling, and best practices change.

To support this, organizations maintain a **private working copy** of the repository while selectively syncing improvements from upstream.

This repository includes a reference sync mechanism built around a **reviewed pull request** — upstream improvements are *proposed*, never auto-applied:

* Documentation: [docs/UPSTREAM_SYNC.md](https://github.com/project-noemi/agents/blob/main/docs/UPSTREAM_SYNC.md)
* Script: [scripts/sync-upstream.sh](https://github.com/project-noemi/agents/blob/main/scripts/sync-upstream.sh) — detects drift, merges (favouring local customizations), and opens a PR
* Test harness: [scripts/test-sync-upstream.sh](https://github.com/project-noemi/agents/blob/main/scripts/test-sync-upstream.sh) — offline verification of the sync logic (no network or `gh` required)
* Agent instruction: [docs/SYNC_AGENT_PROMPT.md](https://github.com/project-noemi/agents/blob/main/docs/SYNC_AGENT_PROMPT.md) — a drop-in prompt for a **scheduled Claude Code routine** that opens the PR for you

How it works:

* conflicting upstream hunks are auto-resolved in favour of your customizations (`-X ours`), and **every overridden file is surfaced in the PR body** for human review
* structural conflicts (rename, modify/delete) stop the run for manual resolution, then resume with `--continue`
* a duplicate guard means a daily run never piles up sync PRs — it reports the open one until a human merges it

This allows teams to:

* pull in updates from the core architecture on a daily or weekly schedule
* avoid overwriting local customizations — and see exactly what was kept vs. dropped
* keep a human in the loop on every upstream change via reviewed PRs
* stay aligned with the evolving NoéMI model

This model combines:

* **stability** (your controlled internal implementation)
* with
* **adaptability** (continuous improvements from upstream)

The result is a system that does not become obsolete as the AI landscape evolves.

---

## Why This Exists

AI adoption is already happening inside most organizations, but either without structure, or with too many constraints driving people toward Shadow AI.

Common patterns include:

* fragmented tool usage across teams ("Shadow AI")
* inconsistent outputs and quality
* unclear security boundaries and data leakage risks
* no reliable way to measure ROI or operational impact

Project NoéMI addresses this by rejecting the **Replacement Trap**—the idea that AI's primary value is reducing headcount.

Instead, it introduces a **Virtual Workforce model**, where:

* **AI Agents (Virtual Coworkers)** handle repeatable, data-intensive, first-pass work
* **Humans** handle review, exceptions, and decision-making
* The **Guardian Layer** (AI monitoring AI) ensures continuous control, compliance, and safety

This is not about experimentation.
This is about **operationalizing AI securely and at scale**.

---

## The Core Idea

This is not a software tool.
This is a **system for redesigning how work gets done**.

Instead of individuals using AI tools in isolation, you get:

* defined AI roles (Virtual Coworkers)
* structured task execution (Skills)
* controlled system interaction (Protocols)
* enforced governance (Phase 0 Security + Guardian Layer)

---

## The 1:50 Equilibrium & Human Workforce Model

While AI agents perform execution, humans govern the system.

Project NoéMI introduces the **1:50 Equilibrium**—a scalable organizational model:

* **Accelerators (Pilots):** design architecture, implement security, and govern the AI ecosystem
* **Practitioners (Crew):** build and orchestrate agent workflows ("vibe coding")
* **Explorers (Passengers):** domain experts who define problems and validate outputs

In practice, one Accelerator uses the NoéMI framework to keep about 50 AI users — Explorers or Practitioners — accelerating at the pace of AI, so they do not fall behind.

This model is reinforced in the hackathons of the 40-hour NoéMI Accelerator, where participants earn **Badges of Completion (micro-credentials)** issued with **George Mason University (GMU)** across three levels after a validated live deployment:

* AI Fluent Professional
* AI Implementation Specialist
* AI Governance Architect

The objective is not to turn everyone into an AI engineer, but to create a **governed system where AI can scale safely across the organization**.

---

## Security First: Phase 0 Security

Before deploying any agents, organizations must establish a **security baseline**.

Most AI initiatives start with prompting.
NoéMI starts with **control of the data perimeter**.

Phase 0 addresses:

* Shadow AI (unauthorized tool usage)
* data classification and boundary definition
* credential and access management (Fetch-on-Demand secrets)
* deployment of Guardian agents for monitoring

Without Phase 0, scaling AI introduces risk faster than value.

👉 Start here: [docs/PHASE_ZERO_SECURITY_BASELINE.md](docs/PHASE_ZERO_SECURITY_BASELINE.md)

---

## What This Repository Is (And Isn't)

### This IS:

* a reference architecture
* an AI Virtual Workforce blueprint
* a library of governed agent specifications
* a foundation for building production systems

### This is NOT:

* a SaaS product
* a no-code automation tool
* a runtime or execution engine
* the NoéMI Accelerator itself

It is designed to work with orchestrators such as:

* n8n (primary orchestration layer in the NewPush Labs stack)
* Gemini CLI (Flash via `scripts/resolve-gemini-model.js`, or the stable alias `gemini-flash-latest`)
* Claude Code
* OpenAI Codex
* LangChain
* Grok Build (local CLI / TUI — install per platform in [docs/tool-usages/grok-build-local-workspace.md](docs/tool-usages/grok-build-local-workspace.md))
* Grok hosted Custom Agents / Projects / Skills (the Gems and Custom GPT equivalent; see [docs/tool-usages/grok-custom-agents.md](docs/tool-usages/grok-custom-agents.md))

All reference tooling and Docker images use **Node.js 24** as the technical baseline for cross-fleet compatibility.

---

## Getting Started

**Business / Decision Makers**
→ [docs/PROJECT_REFERENCE.md](docs/PROJECT_REFERENCE.md)
(Strategy, Virtual Workforce model, organizational impact)

**Security / IT Leaders**
→ [docs/PHASE_ZERO_SECURITY_BASELINE.md](docs/PHASE_ZERO_SECURITY_BASELINE.md)
(Security foundation and readiness)

**Practitioners / Builders**
→ [docs/examples/zero-to-first-agent.md](docs/examples/zero-to-first-agent.md)
(Building your first Virtual Coworker)

**Coders / Deploy a loop**
→ [docs/examples/build-your-coding-loop.md](docs/examples/build-your-coding-loop.md)
(Issue → plan → PR on your private `{company}-agents` copy)

**Volunteer club officers / Explorers and Builders**
→ [Club operations (Rotary example)](examples/rotary-club-operations/)
(A generic club-operations persona plus a Rotary District 1911 deployment; minutes, calendar, and speaker-brief exercises)

**Onboarding by Platform** — the same 15-minute read-only win as **Start here**, for the guide that matches your machine:
→ [macOS / Linux](docs/examples/macos-linux-kickstart.md)
&nbsp;·&nbsp; [Windows](docs/examples/windows-kickstart.md)
&nbsp;·&nbsp; [ChromeOS](docs/examples/chromeos-kickstart.md)
(Not sure, or want the concepts first? Use the [platform chooser](docs/examples/cross-platform-kickstart.md) or [zero-to-first-agent.md](docs/examples/zero-to-first-agent.md).)

**Contributors**
→ [CONTRIBUTING.md](CONTRIBUTING.md)
(Contribution workflow, agent and skill standards)

**Visual Orientation**
→ [docs/visuals/README.md](docs/visuals/README.md)
(System maps and flows)

---

> **Working in this repo?** `CLAUDE.md` and `GEMINI.md` are **generated** context files — built from `templates/context/` plus the active agents, skills, and MCP protocols. After changing any of those sources, run `node scripts/generate_all.js` to refresh them. Don't hand-edit `CLAUDE.md` or `GEMINI.md`: regeneration overwrites manual changes, and CI checks them against golden fixtures.

---

## Attribution

> Attribution: AI TRiSM (AI trust, risk and security management) is a framework defined by Gartner, Inc. Gartner® is a registered trademark and service mark of Gartner, Inc. and/or its affiliates in the U.S. and internationally.

The 4 Ds of AI Fluency — Dakan, R. and Feller, J., "Framework for AI Fluency," v1.1, CC BY-NC-ND 4.0.

---

## License & Transparency

**Category:** [Fair Source](https://fair.io/)
**License:** Functional Source License ([FSL-1.1-Apache-2.0](LICENSE))
**Promise:** [NoéMI Transparent Source Guarantee](docs/TRANSPARENT_SOURCE.md)

NoéMI uses a Fair Source distribution model. You are free to read, modify, use, and redistribute the framework; the only restriction is offering NoéMI itself as a competing commercial managed service. To ensure an ever-growing open-source commons, **each published version of NoéMI (tracked via tagged releases) automatically converts to the pure Apache 2.0 license exactly two years after its publication date.**

Beyond the license, NoéMI is built on **spec-and-governance transparency**: every agent persona, skill, value lens, operating profile, and MCP protocol is a versioned, human-readable spec, and the runtime context generated from them is deterministic and CI-verified. Read the [Transparent Source Guarantee](docs/TRANSPARENT_SOURCE.md) for the five auditable clauses behind the **NoéMI Transparent™** mark.

---

## Context

* **Project NoéMI** — the framework, its methodology and the 4D framework; the GMU-backed 40-hour accelerator is the ramp onto it
* **This repository** — the implementation blueprint for the Virtual Workforce
* **NewPush** — the founding cybersecurity and infrastructure organization

---

👉 Continue with: [docs/PROJECT_REFERENCE.md](docs/PROJECT_REFERENCE.md)
