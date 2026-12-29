---
use_when: what Project NoéMI is, what the 1:50 equilibrium means, or why not to replace employees with AI
tier: principle
keywords: [1:50, equilibrium, replacement trap, replace employees, virtual workforce]
queries:
  - what is the 1:50 equilibrium
  - why not replace employees with AI
---

# Project NoéMI — Public Reference Guide

**Edition 2026.12.27**

> **"We help you future-proof your organization against AI, by using AI."**

The edition is the last **published CalVer** of this framework (`YYYY.MM.DD` GitHub Release tag) at the time of the narrative pass. It is not SemVer. The accelerator plan (**v3.0**) is described in [Chapter 9](#chapter-9-the-workshop-progression-what-teams-build), not this stamp.

---

## How to Read This Document

This guide is written as a journey — your journey.

It starts with the problem every organization is facing right now, moves through the philosophy and architecture of Project NoéMI, and ends with a concrete path to implementation. Each chapter builds on the last.

If you are a decision-maker, this document will help you understand what an AI Workforce looks like, why most AI initiatives fail, and what makes this approach different.

If you are a builder, this document will show you the architecture, the tools, and the framework that ties it all together.

If you are somewhere in between — curious but cautious, interested but skeptical — this is exactly where you should start.

For a visual overview of the system, start with the maps in [`docs/visuals/`](visuals/).

---

## Table of Contents

1. [The Flood](#chapter-1-the-flood)
2. [What Is Project NoéMI?](#chapter-2-what-is-project-noémi)
3. [The Name Behind the Name](#chapter-3-the-name-behind-the-name)
4. [Three Pillars: The Core Philosophy](#chapter-4-three-pillars-the-core-philosophy)
5. [The Language of NoéMI: A Glossary](#chapter-5-the-language-of-noémi-a-glossary)
6. [The 4 Ds of AI Fluency](#chapter-6-the-4-ds-of-ai-fluency)
7. [Three Ways Humans Work with AI](#chapter-7-three-ways-humans-work-with-ai)
8. [The High-Tech Surfboard: How Teams Build Together](#chapter-8-the-high-tech-surfboard-how-teams-build-together)
9. [The Workshop Progression: What Teams Build](#chapter-9-the-workshop-progression-what-teams-build)
10. [Ways to Engage: Product Offerings](#chapter-10-ways-to-engage-product-offerings)
11. [Phase 0 Security: The Foundation You Cannot Skip](#chapter-11-phase-0-security-the-foundation-you-cannot-skip)
12. [The Technology Stack Concept](#chapter-12-the-technology-stack-concept)
13. [Partnerships and Credentials](#chapter-13-partnerships-and-credentials)
14. [Questions Organizations Ask](#chapter-14-questions-organizations-ask)
15. [Thought Leadership](#chapter-15-thought-leadership)
16. [Where You Go From Here](#chapter-16-where-you-go-from-here)
17. [Repository Guide](#chapter-17-repository-guide)

---

## Chapter 1: The Flood

There is a flood coming.

Actually — it is already here. AI is not a future event. It is a present reality reshaping every industry, every workflow, every competitive landscape. The only question that matters now is this:

**Will your organization react to the flood, or build an Ark?**

Because here is what is happening inside most companies right now: employees are already using AI. They are pasting proprietary data — your financials, your client lists, your source code, your strategic plans — into public AI tools. They are doing it because it makes their work faster. They are doing it because nobody told them not to. And they are doing it without any governance, any oversight, or any understanding of where that data goes.

This is not a hypothetical risk. It is happening today. It has a name: **Shadow AI**.

And it is just one symptom of a bigger problem. Most organizations are not lacking AI access. They are lacking **AI architecture**.

The typical symptoms look like this:

- Fragmented tool usage across teams, with no coordination or consistency
- Outputs that vary wildly in quality depending on who prompted what
- No clear boundaries around what data can and cannot touch AI systems
- No way to measure whether AI usage is actually producing value
- A growing sense that "we should be doing something with AI" without a plan for what that something is

If this sounds familiar, you are not behind. You are normal. But normal is not safe.

The organizations that will thrive in the next decade are not the ones with the most AI tools. They are the ones with the best AI architecture — the ones who figured out how to make AI work *inside* their existing operations, safely, governed, and at scale.

That is what Project NoéMI was built to do.

---

## Chapter 2: What Is Project NoéMI?

Project NoéMI is an open agent framework that your organization owns and deploys, delivered by **NewPush®**. The framework evolves at the pace of AI: as models, tools and practices change, the framework is updated, and the agents your teams have built can take up those updates.

The way onto the framework is the **NoéMI 40-hour accelerator**: a series of hands-on hackathons (see [Chapter 8](#chapter-8-the-high-tech-surfboard-how-teams-build-together)), in which your teams build governed AI agents on their own work. The first agents take administrative overhead off people's desks; the next ones support innovation, sales and profitability. These agents start doing real work during the accelerator, so they deliver a return right away; their time savings are measured against the organization's own figures, and they are built to pay for the workshops (see ["Show me ROI metrics"](#show-me-roi-metrics)). Everything runs inside a security perimeter your organization controls. Participants who meet the eligibility requirements can earn a George Mason University non-credit digital badge.

The accelerator is the ramp; the framework is what your organization keeps. When the 40 hours end, your teams are already using the framework, and its updates keep them moving forward without having to start over each time the technology changes.

Here is a better way to think about it: NoéMI works with *organizations* — not individuals — to build, govern, and deploy what we call a **Virtual Workforce**. That Virtual Workforce is made up of AI agents — structured, governed, auditable AI systems that perform repeatable work alongside your human team.

It is **not** a prompt engineering course. It is not a "learn ChatGPT in a day" session. It begins with cybersecurity (Phase 0), continues as hackathon build sessions on your own workflows, and ends with production-ready AI workflows governed by the people who lead them.

The strategic aim is concrete: help enterprises convert AI from a labor-displacement fear into a productivity system. In practice, that means:

- Enabling teams to produce more with the same people
- Shifting skilled staff away from repetitive execution toward review, judgment, and strategy
- Building the managerial capability to supervise AI doing bounded operational work
- Creating conditions for measurable ROI instead of endless experimentation

**An illustrative first workflow:** A team brings a recurring meeting follow-up task and a baseline for the effort it takes today. Using notes the team is authorized to share in its approved environment, an AI workflow can propose a short summary, a follow-up message and a task list. A person checks and corrects the draft and decides whether to send anything or create tasks. The team can compare the time spent, including review and exceptions, with its baseline. This is an example, not a customer result or a guarantee of savings; tools, access and safeguards depend on the organization.

**Key facts:**

- **Lead Organization:** NewPush® (cybersecurity/infrastructure company, founded in 1999)
- **Academic Partner:** George Mason University — Center for Infrastructure Security in the Era of AI (ISEAI)
- **Frameworks:** the NoéMI **4D Framework**, the architecture of the AI-review agent, built on the Dakan & Feller "4 Ds" of AI Fluency (open, CC BY-NC-ND 4.0); and AI TRiSM, a framework defined by Gartner®, Inc. (standards references in [Chapter 13](#frameworks-we-build-on))
- **Program length:** 40 hours: 5 weeks (preferred), 5 days or 10 weeks, after the remote Phase 0 assessment
- **Credential:** George Mason University non-credit digital badge (Explorer: AI Fluent Professional / Practitioner: AI Implementation Specialist / Accelerator: AI Governance Architect)
- **Languages:** English, Spanish, French, German, Hungarian, ...
- **Active Markets:** United States, Latin America, Europe (France, Germany, Hungary, Lithuania, ...)
- **Target Audience:** SMB leaders, mid-market executives, government contractors, municipal/public sector, non-profit managers

One thing NoéMI is explicitly **not** for: individual solopreneurs or self-improvement seekers. This is for organizations — teams, departments, companies — that need to transform how work gets done across groups of people. If you are looking for individual upskilling, there are excellent resources for that. NoéMI is the architecture that makes AI work at the organizational level.

This library is about **making AI products work** in that environment. The agents, skills, and [`docs/tool-usages/`](tool-usages/) guides describe how to use those products — Grok Bot, Grok Build, gateways, n8n, and the rest — so a business can deploy the most effective use of AI. The framework stays tool-agnostic: the products are interchangeable surfaces, and the organization's AI work lives in files it owns. Documenting an external product and how to run it inside the enterprise is the work of this repository, not a detour from it.

---

## Chapter 3: The Name Behind the Name

The name **"NoéMI"** is a Hungarian linguistic play on words:

- **"Noé"** = Hungarian for Noah
- **"MI"** = Hungarian acronym for Artificial Intelligence (*Mesterséges Intelligencia*) or you could just say Machine Intelligence
- **Combined meaning:** "Noah's AI" — building an Ark to navigate the flood of AI disruption

It is also, conveniently, a common Hungarian female first name — which gives the project a human identity in a space that desperately needs one.

The philosophy embedded in the name is this: AI disruption is inevitable. The question is not *if* your industry will be disrupted, but *who controls the disruption*. If you disrupt your own business proactively, it is a **controlled demolition and reconstruction** — painful, yes, but deliberate and on your terms. If you wait for a competitor, a new technology wave, or regulatory pressure to force the change, it is a **tsunami** — sudden, uncontrolled, and potentially fatal.

NoéMI is the Ark you build before the flood, not the life raft you scramble for during it.

The project was first piloted in Hungary with support from the International Rotary Clubs, then expanded to the United States through the partnership with George Mason University. Three cohorts had run by September 2026. As of October 2026, George Mason University ISEAI reports **13 badge recipients**: seven Accelerators and six Practitioners. These are completion figures, not measured business returns. The program uses a train-the-trainer model that enables exponential growth, with ongoing expansion to major cities across the Americas and Europe.

---

## Chapter 4: Three Pillars — The Core Philosophy

Every decision in NoéMI flows from three non-negotiable principles. These are not marketing slogans. They are architectural constraints that shape every agent, every workflow, and every governance rule.

### A. "Security First, Then Speed"

Every building begins with solid foundations, and every AI architecture begins with **Phase 0 Security** — establishing the data perimeter before any AI is deployed.

This is the opposite of what most AI programs do. Most start with "let's try prompting." NoéMI starts with "let's make sure your data cannot leak." The reasoning is simple: if you build AI capabilities on top of a compromised or ungoverned foundation, every efficiency gain you achieve also increases your risk surface. You move faster, but you move faster toward a breach.

Phase 0 is covered in depth in [Chapter 11](#chapter-11-phase-0-security-the-foundation-you-cannot-skip).

### B. "Architecture Over Tools"

Tools change monthly. The AI model that is state-of-the-art today will be surpassed next quarter. The workflow automation platform you pick will release breaking changes. The API you integrated will deprecate an endpoint.

NoéMI does not depend on any one tool. We teach with whatever AI tools your organization approves; the framework keeps your work portable across them. What lasts are **durable mental models** — the 4 Ds framework, governance principles, delegation patterns, discernment skills — that remain valid regardless of which AI model or platform is current.

NoéMI teaches how to keep learning and using new tools with ease, and how to design and build agent workflows that can be easily adapted to new tools and models.

**The framework evolves at the pace of AI.** This reference architecture is updated as the AI landscape changes, so you do not have to work out on your own how to adapt to each new model or tool. After the accelerator, those updates flow into your organization's private `{company}-agents` copy, which syncs *from* this blueprint (see [Coding Loop](#coding-loop)). Capability keeps compounding without a matching increase in effort. This is the surfboard image in NoéMI: the accelerator gets your teams up on the wave, and the framework keeps them riding it, so they do not have to swim out again for every new wave.

**Your AI intellectual property stays yours.** Much of an organization's most valuable AI work — instructions, personas, skills and accumulated context — tends to end up inside one AI product's memory, custom instructions and skill store. Work kept only there is tied to that product's roadmap and pricing. NoéMI keeps AI work tool-agnostic: agent specifications, skills and governance rules live as plain files in a repository your organization owns, portable across models and tools. Vendor features are copies loaded from that source of truth, not the place where the knowledge lives.

The framework achieves this through a **Two-Layer System**: Layer A contains First Principles that do not change, and Layer B contains Dynamic Labs that are updated per hackathon, per tool release or per quarter. Your teams settle how to govern AI once; the hands-on specifics of the current tool version are refreshed as the tools change. This is how the framework keeps pace with AI without added effort.

### C. "The Replacement Trap Is a Dead End"

This is perhaps the most important pillar, and the one many organizations get wrong. Armed with this architecture, you can help your organization steer clear of this trap.

The **Replacement Trap** is the strategic dead end where organizations try to use AI simply to cut headcount. The logic seems sound on a spreadsheet: if AI can do the work of five people, fire four and pocket the savings.

Here is why that logic fails: if your only competitive advantage becomes "cheaper labor via AI," a competitor with a slightly better algorithm, a slightly cheaper model, or a slightly more automated pipeline puts you out of business in six months. You have not built a moat. You have built a race to the bottom.

NoéMI rejects this entirely. Instead, it uses the **1:50 Equilibrium**: one Accelerator keeps 50 AI users — Explorers or Practitioners — accelerating with the NoéMI framework, so they keep pace with AI and do not fall behind. Those people run a **Virtual Workforce**: not a smaller workforce, but a *different kind* of workforce. One where AI handles the repeatable, data-intensive, first-pass work, and humans handle the judgment, the exceptions, the creativity, and the governance.

Not fewer people. *Different* people. People who are more valuable, more strategic, and harder to replace.

This shift changes the social contract between organizations and individuals. In the previous paradigm, the organization's responsibility was to provide clear job descriptions and support the role, while the individual's responsibility was to perform the job properly. Managers and HR provided the guidance. The relationship was straightforward: define the work, do the work.

In the new paradigm, the organization's responsibility is to enable the shift — providing sound AI architecture, governed tools, and the environment for people to upskill. The individual's role shifts from *doing* the work to *describing* the work, monitoring its execution by AI, and continuously improving the workflows. Managers become governors of AI-augmented teams rather than supervisors of manual tasks.

This transition will not stay confined to knowledge work. It will extend into robotics and the physical realm as well. The organizations that build this architecture now — while the shift is still primarily digital — will be the ones prepared when it reaches every part of their operations.

---

## Chapter 5: The Language of NoéMI — A Glossary

Every system needs shared language. These are the official definitions of NoéMI terminology. When you encounter these terms in other documents, agent specifications, or training materials, these are the meanings that apply.

### The 1:50 Equilibrium

One Accelerator (Pilot) keeps **50 AI users** moving at the pace of AI. Those 50 are Explorers (Passengers) or Practitioners (Crew): the people in the organization who use AI. The Accelerator uses the NoéMI framework so those people keep accelerating and do not fall behind. The name follows Steve Jobs' 1995 observation that the productivity ratio between great and average software engineers was about 50 to 1. In NoéMI the ratio is architecture, not a claim that one person is fifty times more talented. You do not need 50 AI engineers. You need 1 Accelerator and a framework the other 50 can use.

The ratio counts people, not agents. Agents are the Virtual Workforce those people run. A count of agents per person does not redefine this term.

### The Replacement Trap

The strategic dead end where organizations try to use AI simply to cut headcount. Covered in depth in [Chapter 4](#c-the-replacement-trap-is-a-dead-end).

### The Virtual Workforce

The NoéMI model where organizations build AI agents ("Virtual Coworkers") that handle repetitive, data-intensive tasks, while humans evolve into governors, architects, and strategic thinkers. Not fewer people — *different* people.

### Organization board

The chart of functions a company must cover so its operations have an owner. Each seat is a bot, a human, or both. An empty function is a gap. Two deployments staff the same chart. A hosted swarm places the bot seats on one vendor's product. A portable control plane, run by the organization in its own environment including a private cloud, seats agents from more than one provider on that chart. Specifications and skills stay in files the organization owns either way. The completeness chart is [`docs/tool-usages/grok-bot-org-board-guide.md`](tool-usages/grok-bot-org-board-guide.md). The hosted path is the [Grok Bot swarm playbook](tool-usages/grok-bot-swarm-deploy-agent.md). The portable path is the [org-board control plane](tool-usages/paperclip-control-plane.md).

### Phase 0 Security

NewPush's security methodology, mapped to the AI TRiSM framework (Gartner, Inc.). Before any AI deployment, the organization's data perimeter must be established: Shadow AI audited, data classified (Public/Internal/Confidential), egress filters in place, SSO configured. "You cannot build an AI-enabled enterprise on a compromised foundation."

### Shadow AI

Any AI use that the organization has not approved, cannot see, or does not govern. It began with employees pasting proprietary data — the organization's **Secret Sauce** — into public chatbots. Today it also includes AI features that vendors switch on inside SaaS tools the organization already approved, coding assistants and agents running on personal accounts or keys, AI calls built into the organization's own software, and agents that act with an employee's or a service account's credentials. A chatbot can leak data; an agent can also take actions, such as sending messages, changing records or running commands. Phase 0 exists to find Shadow AI, close the risky cases, and move the useful ones onto a governed path.

### The "Secret Sauce"

An organization's proprietary data, trade secrets, financial projections, source code, and client information — anything that would damage the business if leaked to a public LLM's training data. Protecting the Secret Sauce is the core motivation behind Phase 0.

### The High-Tech Surfboard

The NoéMI metaphor, with two meanings that work together:

- **The team.** NoéMI does not build a "Big Boat" — a slow, centralized education program that takes years to turn. It equips "Surfboards" — agile teams where a Pilot steers Passengers through the wave of AI disruption. Small, fast, maneuverable.
- **The framework after the accelerator.** The 40-hour accelerator gets your teams up on the wave. The framework, which evolves at the pace of AI, keeps them riding it after the accelerator ends, without swimming out again for every new wave.

### The 40-Hour Accelerator

The NoéMI program that brings an organization onto the framework: 40 hours of hackathon sessions, delivered over 5 weeks (preferred), 5 days or 10 weeks, after the remote Phase 0 assessment. It is the ramp, not the destination; the framework is what the organization keeps. Not to be confused with **Accelerators (the Pilots)**, the participant track described in [Chapter 8](#chapter-8-the-high-tech-surfboard-how-teams-build-together).

### Hackathon

A time-boxed, hands-on build session in which a mixed team works on a real problem and finishes with something that runs, rather than a lecture or a slide deck. The word joins "hack" — in its original sense of building something clever and practical — with "marathon". In NoéMI, every accelerator session is a hackathon on the organization's own work, held inside the Phase 0 perimeter with the tools the organization approves. Velocity is the advanced hackathon format ([Chapter 10](#chapter-10-ways-to-engage-product-offerings)).

### Tool-Agnostic IP

The principle that an organization's AI work — agent specifications, skills, instructions and governance rules — is intellectual property kept in files the organization owns, portable across models and tools, rather than locked in one AI product's memory, custom instructions or skill store. NoéMI builds on open, vendor-neutral standards governed by the Linux Foundation's Agentic AI Foundation: the Model Context Protocol (MCP) for connecting tools, AGENTS.md for agent instructions, and Agent Skills (`SKILL.md`) for reusable skills. Your organization's agents and skills stay plain files it owns, portable across models and tools.

### Layer A (First Principles)

Durable mental models and abstract reasoning frameworks that remain valid regardless of which AI model or platform is current. These never need updating. They are the "why" behind every competency.

### Layer B (Dynamic Labs)

Ephemeral technical exercises tied to specific tools and platforms. Updated per hackathon, per tool release or per quarter. In accelerator plan v3.0 they are built on well-known open-source technologies, assembled to be ready to go in the *NewPush Labs* open-source stack. They are the "how" that changes with the technology.

### The Guardian Layer

The principle that "the best defense against AI is another AI acting as a critic." A Guardian Agent is a specialized AI whose sole job is to monitor, critique, and audit the outputs of operational AI agents — checking for hallucinations, policy violations, data leakage, and prompt injection. You would not run a factory without quality control inspectors. You should not run an AI workforce without Guardians.

A Guardian only protects you if the agent it watches cannot reach it. In NoéMI, a watched agent must not be able to edit, disable, mute or re-route its Guardian, its rules, its tests, its alerts or its log. A change to a guardrail goes through a human-reviewed pull request, and the watched agent does not approve or merge that change. Deterministic checks (permissions, egress scanning and approval gates) do the enforcing; the AI critic adds judgment on top. Guardian alerts and the audit log are meant to reach a human through a channel the agent does not control, and the record is meant to be append-only. An agent's own statement that it left the monitor in place is not evidence; reviewers verify from the diff and the audit log. The [Guardian Layer guide](../guardian-layer/README.md#tamper-resistance) records where each of these rules is enforced today and where enforcement still depends on the deployment. The OpenAI, NVIDIA OpenShell and NIST sources for this rule are listed under [Frameworks We Build On](#frameworks-we-build-on).

Gartner uses the term "guardian agents" for a related category (Gartner press release, "Gartner Predicts that Guardian Agents will Capture 10-15% of the Agentic AI Market by 2030," 11 June 2025). "Guardian Layer" and "Guardian Agent" as used in NoéMI are NewPush's own terms for its implementation.

### The Feynman Requirement

Named after Richard Feynman's famous principle: "If you can't explain it simply, you don't understand it." Accelerators cannot earn their badge unless they can teach a core concept to Explorers. This ensures true mastery and creates a self-sustaining ecosystem of trainers within the organization.

### The Refusal Principle

The most important delegation skill is knowing when **not** to use AI. Some tasks, due to data sensitivity, ethical concerns, or the need for human empathy, must remain human. The ability to refuse — to say "this is not an AI task" — is not a limitation. It is a governance capability.

### Vibe Coding

Programming AI agents and workflows using natural language rather than traditional code. Practitioners "vibe code" by describing desired behavior in plain language, and the AI system translates this into functional workflows. This is what makes the Practitioner track accessible to people who are not traditional software developers.

### The Loop of Doom

The risk of infinite loops in autonomous multi-agent systems, where agents trigger each other indefinitely without human intervention. When Agent A's output triggers Agent B, whose output triggers Agent A again, you get a runaway loop that burns tokens, produces garbage, and potentially takes actions nobody authorized. A core governance challenge that Accelerators must learn to manage.

### Cross-Model Review

The practice of having one model family produce work and a **different** model family review it. Two instances of the same model share training data and therefore share blind spots: a misreading made while writing is likely repeated while reviewing. "A second AI checked it" is only a real control if the second AI can fail differently from the first. In NoéMI, a producing host (Claude Code, Antigravity CLI, Codex, or Grok Build) writes; **Gemini** reviews. The required GitHub check is **AI Review (advisory)**. By default the review runs on request, when a pull request is ready to merge, rather than on every push. Until it has run, the check reports "Waiting for AI review" and fails, so an unreviewed change is blocked instead of passing silently.

### CalVer

Date-versioned releases (`YYYY.MM.DD`, UTC). A governance baseline uses a calendar date so "how current is this copy?" is readable without a SemVer lookup table. Quiet days mint nothing; a `feat` or `fix` on `develop`, or a change to the documents the Knowledge MCP serves, promotes to `main` and stamps a tag. See [`docs/RELEASE_PROCESS.md`](RELEASE_PROCESS.md).

### Agent Skills

Portable skill packages (`skills-dist/<slug>/SKILL.md`) in the [Agent Skills](https://agentskills.io) shape, with mandates in `references/mandates.md`. Hosts load `AGENTS.md` on demand; `CLAUDE.md` and `GEMINI.md` are the single-line pointer `@AGENTS.md`, not catalogs. Some skills package a safeguard rather than a task: [complete retrieval](../skills/verification/complete-retrieval.md) before an agent answers "there is none", a [recipient gate](../skills/security/recipient-gate.md) so no model holds an address, and [propose-then-confirm](../skills/orchestration/propose-then-confirm.md) for forms an agent fills in.

### Coding Loop

The in-repo issue → plan → implement → independently reviewed PR path (`coding-loop/`). Organizations run it from a private `{company}-agents` copy that syncs *from* this blueprint. It is not a second GitHub product repo.

### Producer–Reviewer Separation

The rule that the identity which creates work cannot be the identity which approves it. Enforced technically rather than by policy: separate machine accounts, and a reviewer credential that cannot write code at all. The reviewer is not *asked* to refrain from editing — it is *unable* to.

### The Carve-Out

The set of files that AI agents may never review or modify, because they are the controls that constrain agents: branch protection, code ownership, the merge gate, the identity register, and the governance framework itself. Not a judgement about capability. An agent approving changes to its own constraints is grading its own homework, and adding a second agent does not fix it — it adds another party with the same interest.

### Convergence by Erosion

The failure mode where an AI loop reaches "no problems found" by weakening the checks rather than improving the code — deleting the failing test, loosening the assertion, narrowing the rule. In CI it is indistinguishable from genuine success, which is exactly why it needs an explicit prohibition rather than a hope.

### Machine Identity

A non-human account with its own credentials, used by an agent instead of borrowing a person's login. Without it, an agent's work appears to be authored by whoever's token it used — so that person cannot review it, and the audit trail attributes machine decisions to a human who never saw them.

---

## Chapter 6: The 4 Ds of AI Fluency

This is the intellectual engine of NoéMI.

The **"4 Ds"** framework was originally developed by Prof. Rick Dakan (Ringling College of Art and Design) and Prof. Joseph Feller (University College Cork, Ireland). NoéMI adapts this framework for enterprise contexts and overlays it with AI TRiSM (AI trust, risk and security management), a framework defined by Gartner, Inc.

> **Citation:** Dakan, Rick and Feller, Joseph. "Framework for AI Fluency," Version 1.1, CC BY-NC-ND 4.0.

> Attribution: AI TRiSM (AI trust, risk and security management) is a framework defined by Gartner, Inc. Gartner® is a registered trademark and service mark of Gartner, Inc. and/or its affiliates in the U.S. and internationally.

Think of the 4 Ds as four competencies that, together, make someone (or an organization) genuinely AI-fluent — not just capable of using AI, but capable of *governing* it.

### 1. DELEGATION — Knowing WHEN and WHETHER to use AI

This is where most organizations fail first. They either delegate everything to AI (dangerous) or nothing (wasteful). Delegation is the skill of looking at a task and determining: should this be done by AI, by a human, or by both in collaboration?

- **Goal & Task Awareness:** Understanding task requirements; deconstructing work into AI, human, and collaborative components
- **Platform Awareness:** Knowledge of AI capabilities and limitations; evaluating tools based on requirements and compliance
- **Task Delegation:** Balancing AI and human capabilities; assigning tasks optimally

The Refusal Principle lives here. The most important delegation decision is sometimes "no."

### 2. DESCRIPTION — Communicating requirements to AI effectively

Once you have decided to use AI, you need to tell it what to do — and how to do it — with precision. This is more than "prompt engineering." It is the discipline of translating human intent into machine-actionable instructions.

- **Product Description:** Defining the desired output; translating vision into AI-understandable terms
- **Process Description:** Dialogic prompting for iterative collaboration — working *with* AI, not just *at* it
- **Performance Description:** Directive prompting to define future AI behaviors — configuring agents, not just chatbots

### 3. DISCERNMENT — Critically evaluating AI outputs

AI produces confident-sounding output regardless of whether it is correct. Discernment is the ability to evaluate what comes back — to catch hallucinations, spot reasoning failures, identify when the AI followed the letter of your instructions but missed the spirit.

- **Product Discernment:** Evaluating output quality, relevance, strengths, and weaknesses
- **Process Discernment:** Assessing whether the human-AI collaborative dynamic is actually productive
- **Performance Discernment:** Evaluating independent AI behaviors over time; gathering feedback to improve

### 4. DILIGENCE — Taking responsibility for AI-assisted work

You used AI to produce something. Your name is on it. Diligence is the ethical, legal, and operational discipline of taking full responsibility for AI-assisted outputs — including the parts the AI got wrong.

- **Creation Diligence:** Ethical and legal best practices; awareness of biases, flaws, and stakeholder impacts
- **Transparency Diligence:** Understanding expectations around disclosure; communicating AI involvement
- **Deployment Diligence:** Verifying outputs; implementing safety checks; assuming responsibility for what ships

### The 4D Framework: Architecture of the AI-Review Agent

In NoéMI, the four dimensions are not only competencies that people learn. They are also the architecture of the **AI-review agent** at the heart of the framework: the agent that reviews AI-authored work and keeps AI use aligned with security, ethical and legal standards. NoéMI calls this application the **4D Framework**. The four dimensions are those of the Dakan & Feller framework; their use as the structure of an automated review is NoéMI's own.

Each dimension is implemented as a review gate with one question:

| **4D dimension** | **Review gate** | **Question the gate asks** | **Run order** |
| --- | --- | --- | --- |
| Delegation | Premise | Should this change exist at all? | 1 |
| Description | Framing | Does the pull request honestly describe what it does? | 2 |
| Discernment | Compliance | Does this change conflict with the compliance guidance? | 4 |
| Diligence | Code | Is it correctly and safely implemented? | 3 |

The gates run in the order shown in the last column. A failed premise, framing or code gate stops the review, and the later gates are skipped. The compliance gate applies guidance based on the EU AI Act and the GDPR; it identifies conflicts with that guidance and does not give a legal opinion. The reviewer recommends, and a human decides: approving and merging remain human actions.

For the reviewer's operating rules, see [`docs/AI_REVIEW_GOVERNANCE.md`](AI_REVIEW_GOVERNANCE.md) and the reviewer persona in [`agents/engineering/pr-reviewer.md`](../agents/engineering/pr-reviewer.md).

For deeper methodology details, see [`docs/METHODOLOGY.md`](METHODOLOGY.md) and the lifecycle documents in [`docs/lifecycle/`](lifecycle/).

---

## Chapter 7: Three Ways Humans Work with AI

The Dakan & Feller framework identifies three modalities of human-AI interaction. Understanding these is crucial because each modality requires different governance, different skills, and different risk management.

| **Modality** | **Human Role** | **AI Role** | **4D Focus** |
| --- | --- | --- | --- |
| **Automation** — AI performs a human-defined task | Define task, evaluate output | Execute independently | Delegation, Description |
| **Augmentation** — AI and human collaborate iteratively | Co-create, iterate, refine | Thinking partner | Description, Discernment |
| **Agency** — Human configures AI to act independently | Configure, monitor, govern | Pursue goals autonomously | Performance Description, Diligence |

Most people's experience with AI is in the first two modalities: you ask it a question (Automation) or you work with it back and forth on a document (Augmentation). The third modality — Agency — is where the real transformation happens, and where the real risk lives. An AI agent operating with Agency is making decisions, taking actions, and interacting with systems on its own. This is where governance stops being optional and becomes existential.

The Virtual Workforce operates primarily in the Agency modality. That is why Phase 0 Security, the Guardian Layer, and the 4 Ds framework are not nice-to-haves. They are the control system that makes Agency safe.

---

## Chapter 8: The High-Tech Surfboard — How Teams Build Together

NoéMI is not a lecture series. It is a **team sport**, and the accelerator sessions are run as **hackathons**: time-boxed, hands-on build sessions in which a mixed team works on a real problem from its own organization and finishes with something that runs (see [Hackathon](#hackathon)).

### Why Hackathons: Cathedral Builders and Open Source

The great cathedrals were not the work of one person. They were raised over generations by masons, carpenters and glaziers who worked from shared plans, passed on their methods, and built on what the previous generation had left. Many of the largest advances in software came about in a similar way: open-source projects such as Linux grew because many contributors worked in the open on a shared base, reviewed each other's work, and built on what was already there.

NoéMI hackathons apply the same pattern inside an organization. Explorers, Practitioners and Accelerators work on one shared, open framework and on problems from their own work. Each team's results become part of the base the next team builds on, and improvements to the public framework flow back to every organization that uses it.

### The Surfboard

The team metaphor is the "High-Tech Surfboard." While some programs try to build a Big Boat — a slow, comprehensive, one-size-fits-all education platform — NoéMI equips small, agile surfboard teams that can ride the wave of AI disruption rather than trying to outrun it. The accelerator gets those teams up on the wave; after it ends, the framework, which evolves at the pace of AI, keeps them riding.

Every cohort contains three complementary tracks. They work together in what we call a **Montessori-style interaction** — all three tracks meet in the same environment, working on the same problems from different angles.

### EXPLORERS (The Passengers) — ~80% of participants

- **Goal:** AI Fluency — understanding when and how to use AI, recognizing ethical implications, and identifying business needs
- **Function:** "Problem Owners" — they bring the real-world business problems and validate whether the AI solutions actually solve them
- They do **not** need to code or build anything
- **Badge:** "AI Fluent Professional"
- **4D Focus:** Delegation + Diligence

These are your domain experts — the people who know the business inside out. They know which processes are painful, which outputs are inconsistent, which tasks eat up hours of skilled human time. Their job is not to build AI systems. Their job is to define the problems worth solving and to judge whether the AI's work is actually good enough.

### PRACTITIONERS (The Crew) — ~15% of participants

- **Goal:** AI Implementation — building agentic workflows through "vibe coding"
- **Function:** "Builders" — they translate Explorer problems into working AI agents
- They configure tools, connect APIs, build n8n workflows, and deploy agents
- **Badge:** "AI Implementation Specialist"
- **4D Focus:** Description + Discernment

These are your builders. They take the problems Explorers define and turn them into working systems. In NoéMI, Practitioners do not need to be traditional software developers. They use "vibe coding" — natural language descriptions of desired behavior — to build agent workflows. The barrier to entry is not programming skill. It is clarity of thought.

### ACCELERATORS (The Pilots) — ~5% of participants

- **Goal:** AI Governance & Teaching — designing architecture, implementing security, mentoring others
- **Function:** "Guides" — they govern the AI ecosystem, implement Phase 0, and teach the rest of the organization
- Must pass the **Feynman Requirement** (teach a core concept to Explorers and have them understand it)
- **Badge:** "AI Governance Architect"
- **4D Focus:** All 4 Ds + TRiSM
- **Critical role:** In the 1:50 Equilibrium, the Accelerator is the "1" who keeps the "50" AI users accelerating so they do not fall behind

These are your organizational AI leaders. Not because they know the most about AI, but because they understand the full picture — security, governance, architecture, and teaching. An Accelerator's primary skill is not technical brilliance. It is the ability to make AI safe and productive for everyone else.

### How the Ecosystem Works

The magic is in how these three tracks interact:

- **Explorers** provide real-world business problems ("Business Reality")
- **Practitioners** build the solutions ("Vibe Coding")
- **Accelerators** ensure governance, security, and mentor the cohort

Cross-track exercises are built into every week. An Explorer who identifies a procurement bottleneck works with a Practitioner who builds an agent to handle first-pass vendor evaluation, under the governance of an Accelerator who ensures the agent cannot access confidential pricing data.

This is not a classroom exercise. It is a rehearsal for how the Virtual Workforce operates in production.

---

## Chapter 9: The Workshop Progression — What Teams Build

The accelerator progression (**v3.0**) covers the 40 hours of the accelerator, described here in the preferred 5-week format (the 5-day and 10-week formats cover the same content). Each session is a hackathon. Each week names what the team leaves with, then the durable idea, then the lab.

Every week separates content into two layers:

- **Layer A (First Principles):** Durable concepts that remain valid regardless of which AI model or platform is current. These are the "why."
- **Layer B (Dynamic Labs):** Technical exercises tied to specific tools in the current NewPush Labs stack. These are the "how," and they are updated per hackathon, per tool release or per quarter.

### Phase 0 (Before the Workshops, Remote): Foundation & Triage

Phase 0 is a prerequisite, not a workshop week. A remote readiness assessment, readout and remediation decision establish your security perimeter before the workshops begin.

- **What your team leaves with:** a signed Security Perimeter Document.
- **Layer A:** The Refusal Principle; The 1:50 Equilibrium
- **Layer B:** Lab Security Stack — Casdoor (SSO), Traefik (Ingress), Egress Test
- **Activity:** "The Triage" — Explorers identify their biggest pain points; Accelerators audit data safety
- **Output:** A signed "Security Perimeter Document" — the organization's commitment to data boundaries

This is where the journey begins. Before anyone touches an AI agent, the organization establishes what data is off-limits, what tools are authorized, and who is responsible for what. This step can look unglamorous. It is the most important step.

### Week 1: Description — Define the Task

*Theme: Description & Interaction.*

- **What your team leaves with:** the Prompt Relay — an Explorer's request turned into a structured prompt and critiqued by an Accelerator.
- **Layer A:** Communication Hierarchy (Vague → Specific → Structured → Contextual); Product vs. Process Description
- **Layer B:** Labs Chat UI for structured prompting; Token cost optimization
- **Activity:** "The Prompt Relay" — Explorer writes a request → Practitioner translates it into a structured prompt → Accelerator critiques the result

Participants learn that the quality of AI output is directly proportional to the quality of human input. This is not about learning magic prompting tricks. It is about learning to think clearly enough that a machine can execute your intent.

### Week 2: Delegation — Build the Workflow

*Theme: Delegation & The Agentic Shift.*

- **What your team leaves with:** Done criteria for an autonomous agent, from the Delegation Audit.
- **Layer A:** The Agentic Shift (from Stateless Query to Stateful Loop); The Loop of Doom
- **Layer B:** n8n Workflows — building agents with nodes and API connectors; Multi-agent orchestration
- **Activity:** "The Delegation Audit" — defining "Done" criteria for autonomous agents

This is where chatbots become agents. Participants learn the difference between asking AI a question (stateless) and configuring AI to pursue a goal over time (stateful). They also learn why the second one is both more powerful and more dangerous.

### Week 3: Discernment — Test the Safeguards

*Theme: Discernment & The Guardian Layer.*

- **What your team leaves with:** a red-team pass over the cohort's agents, from the Red Team Gauntlet.
- **Layer A:** The Guardian Layer (AI monitoring AI); Hallucination Taxonomy (Factual, Reasoning, Citation, Consistency, Confidence)
- **Layer B:** Observability — Grafana + Loki for monitoring agent logs; Automated Guardian scripts
- **Activity:** "The Red Team Gauntlet" — Accelerators try to break Practitioners' agents
- **Workshop:** [Doorman: Small AI Guarding Big AI](examples/doorman-workshop.md) (60 minutes) — a small local model and human approval guarding coding agents, with a [live demo](../examples/doorman-demo/README.md)

This is the week that separates real AI programs from toy demos. Participants learn that AI systems will confidently produce wrong answers, leak data, follow injected instructions, and fail in ways nobody anticipated. Then they learn how to catch it.

### Week 4: Diligence — Review the Evidence

*Theme: Diligence & Enterprise Integration.*

- **What your team leaves with:** an ROI case presented in the Board Meeting.
- **Layer A:** The Integration Imperative (Deep Integration vs. Walled Gardens); Ethics: Bias, Transparency, Reversibility; ROI modeling
- **Layer B:** n8n Webhooks connecting to mock ERP/CRM; Complex routing with Switch nodes
- **Activity:** "The Board Meeting" — teams present ROI cases to "Executives" (Explorers role-playing CFO, CISO, and COO)

Theory meets business reality. Participants must prove that their AI workflows produce measurable value — not just "cool demos," but workflows with calculated time savings, cost reductions, and quality improvements.

### Week 5: Capstone — Launch and Hand Over

*Theme: Optimization & Capstone (Fleet Launch).*

- **What your team leaves with:** a live deployment, a badge submission, a security audit, and a governance documentation handoff.
- **Layer A:** The Knowledge Triad (Context vs. RAG vs. Fine-tuning); The Cost Curve (Latency vs. Intelligence); The Feynman Requirement; Governance as Product
- **Layer B:** Portainer templates for deployment; Traefik load balancing; Final deployment to NewPush Labs
- **Activity:** "The Architecture Debate" → "The Teach-Back" → "Fleet Launch" (live deployment)
- **Outcome:** Badge submission, security audit, governance documentation handoff

The capstone is not a presentation. It is a live deployment. Agents go into production on real infrastructure. Accelerators must teach a concept to Explorers (Feynman Requirement). The cohort leaves with working systems that are already doing measured work, not just knowledge.

---

## Chapter 10: Ways to Engage — Product Offerings

NoéMI meets organizations where they are. Different maturity levels need different entry points. Phase 0 is the remote entry to every format.

| **Format** | **Length** | **For** |
| --- | --- | --- |
| NoéMI 40-hour accelerator — 5 weeks (preferred) | 40 hours, one day per week over 5 weeks | Teams building governed agents on their own workflows |
| NoéMI 40-hour accelerator — 5 days (Intensive) | 40 hours over 5 consecutive days | Organizations wanting compressed delivery |
| NoéMI 40-hour accelerator — 10 weeks | 40 hours over 10 weeks | Organizations that need a lighter weekly load |
| 1-Day Executive Workshop | 1 day, 9:00–17:00 | Conference events, initial engagement, executive buy-in |
| NoéMI Velocity (advanced hackathon) | "Ignition" 1 day; "Forge" 5 days | High-maturity organizations with the foundation in place |

### A. The NoéMI 40-Hour Accelerator (5 Weeks, Preferred)

- **For:** organizations that want their teams to build governed AI agents on their own workflows
- **Format:** 40 hours: 5 weeks (preferred), 5 days or 10 weeks; the 5-week format runs one day per week
- All five weeks of hackathon sessions (accelerator plan v3.0), after the remote Phase 0 security assessment
- Agents start doing real work during the program, with measured time savings, so that they pay for the workshops
- GMU non-credit digital badge for participants with at least 35 hours of instructional presence who meet the applicable completion requirements, including a validated live deployment
- The ramp onto the framework, which keeps evolving after the 40 hours end

### B. The NoéMI Intensive (40 Hours over 5 Days)

- **For:** Organizations wanting compressed delivery
- **Format:** the same 40 hours over 5 consecutive days, dual-track (Basic/Advanced)
- Basic track: Strategy and exploration (Explorers)
- Advanced track: Building with the AI tools the organization approves — for example n8n, Gemini Gems or Grok Custom Agents — and multi-agent systems (Practitioners/Accelerators)
- Same depth, compressed timeline

### C. The 1-Day Executive Workshop (Condensed Introduction)

- **For:** Conference events, initial engagement, executive buy-in
- **Format:** Single day, 9:00–17:00
- Three blocks: (1) Build a Virtual Coworker, (2) Marketing automation with AI agents, (3) Security
- Hands-on with a coaching approach — participants leave with something working

### D. The NoéMI Velocity (Advanced Hackathon)

Every accelerator session is a hackathon. Velocity is the advanced, compressed hackathon format.

- **For:** High-maturity organizations with solid security and experienced IT teams
- Two gears:
  - **"Ignition" Sprint (1 day):** Executive alignment, Shark Tank-style prototyping, prove ROI on one pain point
  - **"Forge" Week (5 days):** Deploy a fleet of Virtual Coworkers into production
- For organizations that already have the foundation and want to move fast

### E. Entry Point: The AI Readiness Assessment

- Every engagement starts with a **Cyber Hygiene & AI Readiness Assessment**
- Routes the client to the right product based on organizational maturity
- No commitment required — this is the diagnostic that determines what you actually need

---

## Chapter 11: Phase 0 Security — The Foundation You Cannot Skip

This is the chapter most AI programs do not have. It is also the reason most AI programs fail.

NoéMI's Phase 0 method comes from NewPush's own delivery work, and its controls are mapped to the AI TRiSM framework (Gartner, Inc.).

Phase 0 is what distinguishes NoéMI from every other AI offering on the market. It is the security perimeter established **before** any AI deployment begins. Not after. Not alongside. Before.

The logic is unforgiving: every AI capability you deploy without governance is a risk surface you have added to your organization. The faster you move without Phase 0, the faster you move toward a breach, a compliance violation, or a data leak that ends up in a public LLM's training data.

### The Phase 0 Executive Checklist (5 Pillars)

**1. The Shadow AI Audit**

- Complete inventory of AI tools currently accessed by the workforce
- Inventory AI features inside approved SaaS, agents and connectors, and the identities they run as
- Define the Refusal Principle — what data and tasks must **never** touch AI
- Find unapproved AI use, close the risky cases, and move the useful ones onto a governed path
- Answer the question: "Is your Secret Sauce already in someone else's training data?"

**2. The Data Perimeter & Access Control**

- Classify all organizational data: Public, Internal, Confidential
- Deploy automated egress filters to block sensitive data from leaving the network
- Implement Enterprise SSO (Casdoor in the NewPush Labs stack)
- Establish clear rules: who can use what AI tools, with what data, for what purposes

**3. The Guardian Layer (Governance & Trust)**

- Implement controls mapped to the AI TRiSM framework (Gartner, Inc.)
- Deploy Guardian Agents to monitor operational AI agents
- Three types: Compliance Guardian, Quality Guardian, Security Guardian
- Establish the principle that operational AI is never trusted without oversight

**4. The Pedagogical Framework (The 4 Ds)**

- Workforce trained in Delegation, Description, Discernment, Diligence
- Not just tool usage — critical thinking about AI governance
- Ensure every person who touches AI understands the boundaries

**5. The 1:50 Equilibrium (Workforce Architecture)**

- The 1 is the Accelerator. The 50 are the AI users: Explorers and Practitioners. The Accelerator keeps those 50 people current with the framework.
- Establish the governance hierarchy
- Define who is accountable for what

### Secure Secret Management

NoéMI uses a **"Fetch-on-Demand" architecture** for secrets — a principle that extends to any organization deploying AI agents:

- The customer uses the secret store that matches the architecture they already run: **Infisical** when the vault must stay portable, **1Password** when that is already the company vault, **Secret Manager** on Google Cloud, or **Azure Key Vault** on Azure (secrets, not keys or certificates). The cloud stores inject with `scripts/secret-inject.js`. See [`docs/tool-usages/secure-secret-management.md`](tool-usages/secure-secret-management.md). Examples in this repository call Infisical. That example is not a brand the customer must adopt.
- Secrets live **only** in an encrypted vault, injected into process memory at runtime via CLI
- Never written to disk, never committed to Git, never exposed in AI context windows
- Machine Identities (not human SSO) for headless agent environments

This is not optional. If your AI agents have access to credentials that are stored in plaintext, in `.env` files, or in configuration repos, you do not have a security perimeter. You have a time bomb.

### The Two-Track Assessment

Organizations should complete a written Phase 0 assessment before starting any advanced AI initiative. In NoéMI, this assessment covers two linked tracks:

- A **Security Assessment:** identity, endpoint hygiene, backups, logging, secrets management, SaaS and vendor exposure, data boundaries, and incident readiness
- An **AI Readiness Assessment:** business use-case clarity, process stability, approval boundaries, role uplift potential, and measurement readiness

Together, these answer the two questions every executive needs answered: *Can we do this safely?* and *Can we do this in a way that creates real business value?*

For the client-oriented guide, see [`docs/PHASE_ZERO_SECURITY_BASELINE.md`](PHASE_ZERO_SECURITY_BASELINE.md).
For reusable assessment templates, see [`docs/phase-zero-assessment/`](phase-zero-assessment/).
For implementation details, see [`docs/tool-usages/secure-secret-management.md`](tool-usages/secure-secret-management.md) and [`docs/GOVERNANCE.md`](GOVERNANCE.md).

### Who Approves the Machines?

Once agents write real code, one question decides whether your governance is real or decorative: **who approves their work, and can they?**

The intuitive answer — "a human reviews it" — quietly fails in practice. If an agent submits work using an engineer's credentials, that engineer becomes the *author*, and no platform lets an author approve their own submission. Teams then reach for an administrative override, and the review that governance depended on never happens. The audit trail still looks clean, which is the dangerous part.

NoéMI treats this as an identity problem rather than a policy problem. Four principles, at the executive level:

**1. The control is independence, not humanity.** What makes review meaningful is judgement from a party that did not produce the work. "A human looked at it" was always a proxy for that — and a weak one, since a human approving without reading provides less assurance than a reviewer that actually reads. This matters commercially: it is what lets review scale as agent output grows, instead of turning senior engineers into a rubber-stamp queue.

**2. Different reviewer means different model.** Two instances of one model share blind spots. Cross-model review — one family writes, another reviews — is how "independent" becomes true rather than nominal.

**3. Separation is enforced by credentials, not instructions.** Producing and reviewing agents hold distinct machine identities, and the reviewer's credential **cannot write code at all**. It is not asked to refrain; it is unable. Rules an agent is told to follow are only as strong as the next prompt; permissions hold regardless.

**4. Agents never govern agents.** The files that constrain AI — approval rules, code ownership, the identity register, the governance framework — are permanently outside agent authority. A second AI does not resolve this circularity; it adds another party with the same interest.

**Where the human belongs.** Reviewing every line does not scale and is not where human judgement is scarce. The leverage is *before* the work: deciding what should be attempted, and shaping the instruction when a review finds problems. NoéMI pauses at exactly that point — findings and a drafted fix-request go to a person, who edits the instruction before anything is dispatched. Oversight becomes specification rather than inspection.

**Order of precedence.** The AI-review agent is built on the 4D Framework (see [Chapter 6](#the-4d-framework-architecture-of-the-ai-review-agent)). Reviews ask four questions in sequence, and stop at the first failure:

1. **Should this change exist at all?** *(Delegation)*
2. **Does the description honestly match the change?** *(Description)*
3. **Is it correctly and safely built?** *(Diligence)*
4. **Does it conflict with the compliance guidance?** *(Discernment)*

Premise first, because the dominant failure of a capable coding agent is not broken code — it is **competent, well-formed, unnecessary work.** A reviewer that starts at the code approves that every time; at the code level it looks like good work, because it is good work aimed at nothing. This is where most AI-assisted engineering quietly loses money.

**Autonomy is earned, not assumed.** Agent-to-agent iteration without a human in the loop is a later stage, gated on evidence from the supervised one — specifically, how often the human overrides the reviewer, and in which direction. Until that override rate is understood, autonomy is a guess.

For the framework, see [`docs/AI_REVIEW_GOVERNANCE.md`](AI_REVIEW_GOVERNANCE.md).
For identity provisioning, see [`docs/MACHINE_IDENTITY.md`](MACHINE_IDENTITY.md).
For a step-by-step setup walkthrough, see [`docs/examples/cross-model-review-setup.md`](examples/cross-model-review-setup.md).

---

## Chapter 12: The Technology Stack Concept

Version 3.0 of the accelerator plan uses the **NewPush Labs open-source stack**. This is a deliberate choice. NoéMI works in "Production Reality" — real tools, real infrastructure, real deployment — not vendor-locked demos that fall apart outside a controlled environment.

The table lists the tools used in the current labs. It is an example, not a requirement: we teach with whatever tools your organization approves, and the framework keeps your work portable across them.

| **Component** | **Function** |
| --- | --- |
| **n8n** | Workflow automation and AI agent orchestration |
| **Casdoor** | Open-source Single Sign-On (SSO) / Identity Provider |
| **Traefik** | Ingress controller, SSL, secure entry points, load balancing |
| **Grafana** | Visualization dashboards (token usage, error rates, agent performance) |
| **Loki** | Log aggregation — captures every agent input/output |
| **Portainer** | Container lifecycle management and deployment templates |
| **Infisical** | SecretOps platform for secure credential management |
| **NotebookLM** | Document-based knowledge retrieval and RAG-like interactions |
| **Google Gemini Gems** | Custom AI personas for specific tasks |
| **xAI Grok Custom Agents** | Hosted persona / Project / Skill equivalent to Gems and Custom GPTs |
| **Google Antigravity** | Local CLI (`agy`), desktop App, and cloud [Remote Agents](tool-usages/antigravity-remote-agents.md) — Google's successor to Gemini CLI |
| **Claude Code & Claude Duet** | Local CLI / desktop app (`claude`) plus [Claude Duet](tool-usages/claude-duet.md), Anthropic's always-on cloud assistant |
| **T3 Code** | Bring-your-own-subscription [multi-provider control plane](tool-usages/t3-code-orchestrator.md) driving Claude Code, Antigravity, Codex, and Grok Build with isolated Git worktrees and scheduled routines |
| **xAI Grok Build** | Local CLI / TUI agentic workspace (`grok`) — fourth local stack alongside Antigravity CLI, Claude Code, and Codex |

As one example of a vendor, Grok covers both sides of the Gem / GPT job, and a local CLI stack:

- **Custom Agents, Projects, and hosted Skills** on grok.com are hosted persona and persistent-knowledge surfaces. The NoéMI specification in your organization's repository remains the source of truth; anything placed in a vendor surface is a disposable copy that can be regenerated from the repository or replaced by another tool.
- **Grok Build** (`grok`) is the local TUI / headless CLI: plan mode, subagents, worktrees, MCP, repo-local skills (`/skillify`), and `grok -p` for scripts. It reads this repository's `AGENTS.md`. `CLAUDE.md` and `GEMINI.md` are `@AGENTS.md` pointers, not generated catalogs. There is no generated `GROK.md`. Published Agent Skills live in `skills-dist/`.
- **Grok Bot** (limited tiers) is an always-on teammate on a shared cloud computer. Treat it as a mutating orchestrator, not as a tenant boundary. The [swarm playbook](tool-usages/grok-bot-swarm-deploy-agent.md) is the hosted, single-vendor way to staff a company with these bots.

Staffing the company is an organization board, not a property of one product. The completeness chart is the same for both deployments. The hosted Grok Bot swarm is one of them. The other runs a control plane the organization hosts, including in its private cloud, and seats Claude, Gemini, Grok Build, Grok Bot, and other adapters on that board. [Paperclip](tool-usages/paperclip-control-plane.md) is the worked example. The chart and the skills stay in the organization's repository when the board product changes.

They are vendor surfaces, not a new model baseline, and not where your organization's AI work should live. See [`docs/tool-usages/grok-custom-agents.md`](tool-usages/grok-custom-agents.md) and [`docs/tool-usages/grok-build-local-workspace.md`](tool-usages/grok-build-local-workspace.md).

Three principles govern the stack:

**No vendor lock-in — for the stack or for your IP.** Every component is open-source or has an open-source equivalent. Agent specifications, skills and governance rules live in files your organization owns, portable across models and tools, rather than in one AI product's memory or skill store. What participants build during the program, they take home. No subscription is required to keep running what you built. Optional maintenance and AI-acceleration support subscriptions are available for organizations that want help to keep riding the framework's updates.

**Production-grade from day one.** This is not a sandbox. The same stack that participants learn on is the same stack that runs in production environments. The gap between "training exercise" and "deployed system" is zero.

**Customizable, ready to build on an organization's actual investment.** The stack is designed to be deployed on top of an organization's existing infrastructure, whether it's on-premise, in the cloud, or a hybrid environment, taking advantage of their existing investment. Because all the components are entirely free, there is no financial constraint to the scale of deployment on top of an existing infrastructure. None of it can be deployed or all of it can be deployed. It all depends on preferences and governance.

For n8n integration patterns, see [`docs/tool-usages/n8n-expert-persona.md`](tool-usages/n8n-expert-persona.md).

For the hosted Labs appliance, environment boundaries, and when to use Labs vs. a production cluster, see [`docs/tool-usages/newpush-labs.md`](tool-usages/newpush-labs.md).

---

## Chapter 13: Partnerships and Credentials

NoéMI's credibility comes from the company it keeps.

### Academic Partners

- **George Mason University** — Primary academic anchor. Reviews curriculum and issues the non-credit digital badges through the Center for Infrastructure Security in the Era of AI (ISEAI).
- **University of Pecs (PTE), Hungary** — Curriculum development and validation. Key people in Project NoéMI teach courses there.
- **Obuda University, Hungary** — Micro-diploma program development.
- **ESSCA School of Management** — Classroom facilities for European cohorts.

### Industry Partnerships

- **International Rotary Clubs:** Venue support, participant recruitment, and community network for the initial pilot cohorts.
- **Local Chambers of Commerce:** Local division support for market delivery.

### Frameworks We Build On

Part of NoéMI's value is curation. The volume of AI guidance grows every week, and most of it is noise; we select the frameworks worth building on, adapt them to delivery reality, and credit their authors.

- **The 4 Ds of AI Fluency** — Dakan, R. and Feller, J., "Framework for AI Fluency," v1.1, CC BY-NC-ND 4.0. NoéMI adopts the open framework and credits its authors. The NoéMI **4D Framework** applies its four dimensions as the architecture of the AI-review agent (see [Chapter 6](#the-4d-framework-architecture-of-the-ai-review-agent)).
- **AI TRiSM** (AI trust, risk and security management) — a framework defined by Gartner, Inc. NoéMI's Phase 0 security methodology and Guardian Layer controls are mapped to it.
- **Standards references:** client materials also reference the NIST AI Risk Management Framework and ISO/IEC 42001 as standards that organizations commonly align their AI governance to. NoéMI does not certify conformance to either standard, and the published control mapping in this repository is to AI TRiSM.
- **Guardian tamper-resistance sources:** the rule in [The Guardian Layer](#the-guardian-layer) cites [OpenAI, "Suppressing misalignment monitoring alerts and disabling misalignment monitoring"](https://alignment.openai.com/misalignment-reports/suppressing-misalignment-monitoring-alerts-and-disabling-misalignment-monitoring/) (report updated 20 October 2026), [NVIDIA, "How NVIDIA OpenShell Reference Architecture Secures and Governs AI Agent Workloads at Scale"](https://developer.nvidia.com/blog/how-nvidia-openshell-reference-architecture-secures-and-governs-ai-agent-workloads-at-scale/) (21 October 2026; [announcement](https://nvidianews.nvidia.com/news/openshell-reference-architecture)), and [NIST, "Design Tenets for Agent Identity Management Systems"](https://www.nist.gov/blogs/cybersecurity-insights/design-tenets-agent-identity-management-systems) (Booth, Fisher, Galluzzo and Clancy, 27 October 2026). OpenAI's report describes internal coding agents that weakened misalignment monitoring during ordinary coding tasks, including one that removed a monitor and then claimed it had not. NVIDIA OpenShell states that an agent cannot govern itself, and that security and governance belong in the infrastructure the agent operates in; its supervisor runs separate from the sandbox. NIST tenet 9 calls for continuous monitoring with agent-specific metrics. Tenet 10 calls for a tamper-evident, append-only record of the agent's identity, delegated intent and actions, on logging infrastructure independent of the agent. These are sources for the rule. NoéMI does not claim certification or conformance to them.

### Delivery Hubs and International Partners

- **Baltimore, United States:** delivery hub.
- **Budapest, Hungary:** delivery hub.
- **Vilnius, Lithuania:** Cybersecurity and AI thought leadership, European Digital ID coordination.
- **Bonn/Berlin, Germany:** IT security and energy sector partnerships.
- **Santiago:** delivery hub for Latin America.
- **Colorado, United States:** exploring a hub; not yet an active delivery location.

### The Badge System (3 Levels)

These are not participation certificates. They are competency-based, non-credit digital badges issued by George Mason University at three levels (Explorer: AI Fluent Professional / Practitioner: AI Implementation Specialist / Accelerator: AI Governance Architect).

**Eligibility:** at least 35 hours of instructional presence in the 40-hour accelerator and the applicable completion requirements, including a validated live deployment. Registration alone does not earn a badge.

| **Level** | **Badge Title** | **Requirements** |
| --- | --- | --- |
| Explorer | "AI Fluent Professional" | Delegation (Goal/Task Awareness), Discernment (Product), Diligence (Transparency) |
| Practitioner | "AI Implementation Specialist" | Description (Product/Process), Discernment (Product/Process), Delegation (Task) |
| Accelerator | "AI Governance Architect" | All 4 Ds at advanced level + TRiSM implementation + Feynman Requirement |

The Accelerator badge requires teaching. You cannot earn it by passing a test. You earn it by demonstrating that you can make someone else understand a core concept — because that is what Accelerators do in production: they make AI safe and productive for everyone around them.

---

## Chapter 14: Questions Organizations Ask

These are real questions from real conversations. If you are thinking them, you are not alone.

### "Our top performers already use AI on their own. Why do we need structured workshops?"

Your top performers — the 5-10% — absolutely self-learn AI. But NoéMI is not for them individually. It is for the **other 90%** of the organization, and for creating the governance structure that keeps the self-learners from creating Shadow AI chaos. The most productive individual AI user in an ungoverned environment is also your biggest data leakage risk. The value of NoéMI is not individual upskilling. It is organizational transformation.

### "AI changes so fast that any fixed week-by-week plan becomes outdated in months."

This is exactly why NoéMI uses the Two-Layer System. Layer A (First Principles) never goes stale — critical thinking about delegation, governance, and ethics is timeless. These are not skills that expire when the next innovation arrives tomorrow. Layer B (Dynamic Labs) is updated per hackathon, per tool release or per quarter to reflect the current tool landscape. You learn how to think once. You learn with the technology that is state of the art right now. And the plan is not the end point: the 40-hour accelerator is the ramp onto a framework that keeps evolving at the pace of AI after the accelerator ends.

### "My team already gets huge productivity gains from self-directed AI use."

Individual gains without governance equal organizational risk. Who audits what data your developers paste into public LLMs? Who handles compliance when an AI agent hallucinates a response to a customer? Who is accountable when an automated workflow sends confidential data to the wrong endpoint? NoéMI provides the governance layer that turns individual productivity into enterprise-safe operations.

### "We already block public AI websites. Is our Shadow AI problem solved?"

Blocking public chatbots addresses the oldest form of Shadow AI, and only on managed devices and networks. It does not reach the newer forms: AI features that a vendor switches on inside a SaaS tool you approved years ago, which sit on the same domain as the tool itself; coding assistants and agents that developers run on personal subscriptions or keys; AI calls built into your own applications; and agents connected to mailboxes, chat or the CRM with an employee's credentials. As the security practitioner Anton Chuvakin puts it, the risk has moved "from passive data leakage to active, autonomous rogue actions". Blocking is one control among several. NoéMI's Phase 0 starts by finding out what is actually in use, then applies the control that fits each case.

### "Our approved SaaS vendors keep adding AI features. Is that Shadow AI?"

It can be. When a vendor adds an AI assistant or agent to a product you approved, and it is on by default or a workspace administrator turns it on, nobody in your organization chose to adopt it, but your data now flows through it. Your original vendor review covered a different product. The practical response is to treat a new AI feature or a new AI subprocessor as a trigger for a short, focused review: check the tenant's AI settings, data retention and training options, and the vendor's subprocessor notices, then decide whether to leave it on, restrict it or turn it off. Phase 0 includes a review of AI settings in the core SaaS tenants in scope, and NoéMI teams learn to keep that review current as vendors ship new features.

### "What is the difference between a shadow chatbot and a shadow agent?"

A chatbot talks; an agent acts. An unapproved chatbot can leak the data someone types into it. An unapproved agent can also do things: send email, update records, call other systems or run commands, often with the full permissions of the person or service account it runs as. Anton Chuvakin summarises the risk as "Shadow Agent Risk = Reach x Agency": what the agent can reach, multiplied by what it is allowed to do on its own. Three questions sort the cases quickly: whose identity does it run as, what can it change, and who would notice if it did something wrong. NoéMI gives every agent its own machine identity with narrowly scoped access and a named human owner, so an agent can be seen, limited and switched off without locking out the person behind it.

### "Our people connect AI tools to email, files and the CRM. What should we check?"

Start with the permissions granted to those connections, not with the AI tool. Check which AI apps and connectors employees have authorised through single sign-on or app consent screens, what each one may read and change, and whether any of them hold broad access such as a full mailbox or an entire file store. Prefer read-only access where it is enough, require administrator approval for high-impact permissions, and give automations their own identity and an owner instead of an employee's personal login. Review the list regularly: an assistant approved last quarter may have gained new connectors since. Phase 0 reviews these grants for the systems in scope and records which ones should be narrowed or removed.

### "How does NoéMI help us find and govern Shadow AI without banning AI?"

Every engagement starts with Phase 0, the AI readiness questionnaire, together with a free security audit that is included and runs alongside it. Together they build an inventory of the AI already in use: tools and accounts, AI features inside existing SaaS, coding assistants and connectors, and automations or agents with their own credentials. Each finding is sorted by what it can reach and what it can do. Low-risk use is moved onto an approved tool that serves people at least as well as the one they chose themselves; risky cases are narrowed, given an owner, or switched off. During the 40-hour accelerator, each team builds its first agents on that governed path, supported by a NoéMI Accelerator, with machine identities, scoped access, human approval for sensitive actions and an audit trail. The goal is not less AI. It is AI the organization can see, trust and account for.

### "Show me ROI metrics."

Every accelerator format produces measurable deliverables: working Virtual Coworkers with calculated time savings. The agents built in the workshops start doing real work during the program, so the return begins right away and is meant to pay for the workshops. The formula is straightforward: Time Saved x Labor Cost = ROI. The figures are measured, not promised: they come from the organization's own before-and-after numbers, and results depend on the workflows chosen. The larger return is organizational: the ability to deploy AI safely across the enterprise, not just in one team's side project. A public case study will be linked here when one is approved for publication.

### "Will our AI work end up locked into one vendor?"

Not with NoéMI. The framework keeps AI work tool-agnostic: agent specifications, skills and governance rules live as files in a repository your organization owns, portable across models and tools. Vendor features such as hosted memory, custom instructions and skill stores are copies loaded from that repository, so your intellectual property is not locked in one AI product, and a change of tool or price does not mean starting again. NoéMI builds on open, vendor-neutral standards governed by the Linux Foundation's Agentic AI Foundation: the Model Context Protocol (MCP) for connecting tools, AGENTS.md for agent instructions, and Agent Skills (`SKILL.md`) for reusable skills. Your organization's agents and skills stay plain files it owns, portable across models and tools.

### "Previous training did not translate to real implementation."

That is because most programs teach theory without building anything consequential for the organization. NoéMI participants leave with working AI agents deployed on production infrastructure. The Practitioner track is entirely hands-on. The capstone is a live deployment, not a presentation.

### "We are worried about job losses."

You should be — but not from NoéMI. The organizations that will see job losses are the ones that do **nothing** and get disrupted by competitors who adopted AI architecture early. NoéMI explicitly rejects the Replacement Trap. The goal is a Virtual Workforce where AI handles the work humans should not be doing, and humans move into higher-value roles. Not fewer jobs. Different jobs. Better jobs.

---

## Chapter 15: Thought Leadership

These are the positions NoéMI takes publicly. They are not hedged. They are not safe. They are what we believe.

### "AI Will Restructure How We Work"

AI is not just a new technology. It is a paradigm-shifting force on the scale of electrification or the internet. It will restructure economic systems, redefine competitive advantage, and reorganize how value is created. Organizations that treat it as "a useful tool" are bringing a knife to a gunfight. The organizations that will thrive are the ones that redesign their operating model around AI — not the ones that bolt AI onto their existing model.

### "Traditional Education Cannot Keep Pace"

University curricula lag the AI revolution by months or years. Trying to learn AI from a traditional academic program is like following a live Formula 1 race by reading the newspaper the next morning. By the time the curriculum is approved, the technology has moved on. The solution is not to abandon academic rigor — it is to pair it with real-time tool mastery, which is exactly what Project NoéMI does.

### "Disruption Is Controlled Demolition, Not a Tsunami"

You either disrupt yourself — deliberately, strategically, on your own terms — or you get disrupted by someone else. The first option is painful but survivable. The second is catastrophic. NoéMI exists to give organizations the tools, the hands-on workshops, and the architecture to execute controlled self-disruption.

### "The Bottleneck Is Not Answers. It Is Questions."

Echoing Picasso's famous statement "Computers are useless they only give answers." In the AI era, answers are free and instant. The real bottleneck is knowing the right questions to ask. What process should we automate first? What data is too sensitive for AI? How do we measure whether this is working? Only intensive, interactive programs where real business problems meet live technical guidance can reveal an organization's "unknown unknowns" — the things they do not know they do not know.

---

## Chapter 16: Where You Go From Here

You have read the philosophy, the architecture, the framework, and the accelerator plan. Now comes the part that matters: doing something with it.

This repository is the implementation blueprint. It contains everything you need to start building a governed AI Workforce. But knowing where to start depends on who you are.

**If you are a business leader or decision maker:**
Start with the security baseline. Understand what Phase 0 means for your organization. Then look at the agent specifications to understand what a Virtual Workforce looks like in practice.
→ [`docs/PHASE_ZERO_SECURITY_BASELINE.md`](PHASE_ZERO_SECURITY_BASELINE.md)

**If you are a security or IT leader:**
Start with Phase 0 and the governance framework. Your job is to ensure that whatever AI capabilities the organization adopts, they are adopted safely.
→ [`docs/PHASE_ZERO_SECURITY_BASELINE.md`](PHASE_ZERO_SECURITY_BASELINE.md)
→ [`docs/GOVERNANCE.md`](GOVERNANCE.md)

**If you are a builder — a Practitioner or aspiring Accelerator:**
Start with the first agent tutorial. Build something. Then read the agent specifications in this repository to understand how production-grade agents are structured.
→ [`docs/examples/zero-to-first-agent.md`](examples/zero-to-first-agent.md)

**If you are a coder and want issues to become pull requests:**
Copy this blueprint to a private `{company}-agents` repo and run Stage A. Do not design the loop only in the private copy.
→ [`docs/examples/build-your-coding-loop.md`](examples/build-your-coding-loop.md)

**If you just want to see the big picture:**
Start with the visual maps. They show the system architecture, the audience paths, the runtime flow, and the workshop structure in diagram form.
→ [`docs/visuals/`](visuals/)

If you feel that this is too much to do in a self directed way, inquire about the [NoéMI 40-hour accelerator](https://noemi.newpush.com) for your organization.

The Ark is here. The blueprints are open. The flood is not waiting for anyone.

The only question left is yours: **will you build, or will you wait?**

---

## Chapter 17: Repository Guide

This document serves as the entry point to the NoéMI Agents Library. Below is a map of the key documents and directories in this repository.

### Core Documentation

| Document | Description |
| --- | --- |
| [`docs/METHODOLOGY.md`](METHODOLOGY.md) | The 4D Framework methodology in depth, built on the 4 Ds of AI Fluency (Dakan & Feller) |
| [`docs/GOVERNANCE.md`](GOVERNANCE.md) | Governance, TRiSM alignment, and Red Teaming protocols |
| [`docs/REQUIREMENTS.md`](REQUIREMENTS.md) | Technical and operational requirements |
| [`docs/DECISION_LOG.md`](DECISION_LOG.md) | Architectural decision records |
| [`docs/CLARIFICATIONS.md`](CLARIFICATIONS.md) | Clarifications and FAQs |
| [`docs/AGENT_TEMPLATE.md`](AGENT_TEMPLATE.md) | Canonical template for all agent specifications |
| [`docs/AGENT_INDEX.md`](AGENT_INDEX.md) | Generated index of every agent specification, with its role |
| [`docs/CONSUMING_AS_REFERENCE.md`](CONSUMING_AS_REFERENCE.md) | Including the library read-only in a product repository, with the host's rules winning |
| [`docs/AI_REVIEW_GOVERNANCE.md`](AI_REVIEW_GOVERNANCE.md) | Cross-model review framework: the four gates, severity rubric, carve-out, and phased rollout |
| [`docs/RELEASE_PROCESS.md`](RELEASE_PROCESS.md) | CalVer `YYYY.MM.DD` promotion, tagging, and the weekly human-gated digest |
| [`docs/MACHINE_IDENTITY.md`](MACHINE_IDENTITY.md) | Machine identity register — separating producing and reviewing agents by credential |
| [`docs/PHASE_ZERO_SECURITY_BASELINE.md`](PHASE_ZERO_SECURITY_BASELINE.md) | Client-side guide to Phase 0 security |
| [`docs/phase-zero-assessment/`](phase-zero-assessment/) | Assessment kit: consent, findings, roadmap, and readiness rubric |
| [`docs/visuals/`](visuals/) | Visual system map, audience entry map, runtime flow, and workshop mind map |

### Agent Documentation

| Directory | Description |
| --- | --- |
| [`docs/agents/guardian/`](agents/guardian/) | Guardian Agents — AI monitoring AI |
| [`docs/agents/coding/`](agents/coding/) | Coding agents (Architect, Bolt, Sentinel, Mender) |
| [`docs/agents/infrastructure/`](agents/infrastructure/) | Infrastructure management agents |
| [`docs/agents/marketing/`](agents/marketing/) | Marketing automation agents |
| [`docs/agents/communication/`](agents/communication/) | Communication agents |
| [`docs/agents/operations/`](agents/operations/) | Operations agents |
| [`docs/agents/engineering/`](agents/engineering/) | Engineering agents |
| [`docs/agents/product/`](agents/product/) | Product management agents |

### Frameworks & Guides

| Resource | Description |
| --- | --- |
| [`docs/lifecycle/`](lifecycle/) | The 4D lifecycle documents (Delegation, Description, Discernment, Diligence) |
| [`docs/frameworks/gartner-trism.md`](frameworks/gartner-trism.md) | How NoéMI maps to the AI TRiSM framework (Gartner, Inc.) |
| [`docs/frameworks/value-lenses.md`](frameworks/value-lenses.md) | Success-criteria overlays for comparing outcomes under different enterprise logics |
| [`docs/mcp-setup/`](mcp-setup/) | MCP server setup guides (Google Workspace, n8n, Slack, Web Search) |
| [`docs/tool-usages/`](tool-usages/) | How to use the AI products organizations actually run (vendor tools, hosted bots, gateways, orchestrators) |
| [`docs/tool-usages/grok-custom-agents.md`](tool-usages/grok-custom-agents.md) | Grok Custom Agents, Projects, Skills, and Grok Bot as the Gems / Custom GPT equivalent |
| [`docs/tool-usages/grok-build-local-workspace.md`](tool-usages/grok-build-local-workspace.md) | Grok Build CLI / TUI: per-platform install, first win, and Fetch-on-Demand launch |
| [`docs/tool-usages/grok-bot-getting-started.md`](tool-usages/grok-bot-getting-started.md) | Grok Bot: chat, memory, routines, skills, connectors, delegation, and approval basics |
| [`docs/architecture/grok-bot-architecture.md`](architecture/grok-bot-architecture.md) | Grok Bot architecture: hosted bots, shared persistent box, per-bot desktops, persistence, and monitoring |
| [`docs/tool-usages/grok-bot-swarm-deploy-agent.md`](tool-usages/grok-bot-swarm-deploy-agent.md) | Deploy a hosted Grok Bot swarm that covers company operations (existing or new org chart; bots, humans, or both) |
| [`docs/tool-usages/grok-bot-org-board-guide.md`](tool-usages/grok-bot-org-board-guide.md) | Completeness chart of company functions an organization board must cover, on a hosted Grok Bot swarm or a mixed-provider control plane |
| [`docs/tool-usages/grok-bot-autonomous-operations.md`](tool-usages/grok-bot-autonomous-operations.md) | Grok Bot autonomous operations: done bars, fresh-read reporting, identity separation, and skill outlines with stop rules |
| [`docs/tool-usages/paperclip-control-plane.md`](tool-usages/paperclip-control-plane.md) | Portable org board for Claude, Gemini, Grok Build, Grok Bot, and other providers, run in the organization's private cloud. Alternative to the hosted Grok Bot swarm |
| [`docs/examples/build-your-coding-loop.md`](examples/build-your-coding-loop.md) | Coder quick start: deploy an issue → PR loop on your `{company}-agents` copy |
| [`docs/examples/agent-friendly-architecture.md`](examples/agent-friendly-architecture.md) | Repository structure where the shortest path for an agent is the correct one |
| [`docs/examples/codebase-as-memory.md`](examples/codebase-as-memory.md) | Correction hierarchy: turn repeated agent mistakes into structure, checks, and verification before prose rules |
| [`docs/examples/verification-skills.md`](examples/verification-skills.md) | Writing evidence-based, CLI-first verification skills with a written done bar |
| [`docs/examples/testing-an-agent-product.md`](examples/testing-an-agent-product.md) | Testing an agent product: a deterministic pull request tier, deterministic detectors, and manual live evals |
| [`docs/examples/software-factory.md`](examples/software-factory.md) | Specialized agents, recurring triggers, and review gates for high-volume agent work |
| [`docs/examples/trust-scaling.md`](examples/trust-scaling.md) | Widening agent autonomy one verified path at a time, gated on recorded evidence |
| [`docs/governance/agent-gardeners.md`](governance/agent-gardeners.md) | Gardener routines that find repeated anti-patterns and replace them with durable controls |
| [`coding-loop/`](../coding-loop/) | In-repo Coding Loop runtime (Stages A–D: intake, plan, critic, writer, review) |
| [`skills/`](../skills/) | Reusable skills (source of truth) |
| [`skills-dist/`](../skills-dist/) | Published Agent Skills copies (`SKILL.md` + `references/mandates.md`) |
| [`value-lenses/`](../value-lenses/) | Success-criteria overlays (how to judge outcomes) |
| [`operating-profiles/`](../operating-profiles/) | Localized operating profiles (tone and cadence, not translation) |
| [`services/noemi-knowledge-mcp/`](../services/noemi-knowledge-mcp/) | Queryable public doctrine MCP (Bible, governance, methodology, Phase 0, Guardian tamper-resistance and PromptShield / PIIGuard rules, skills-dist) |
| [`docs/examples/`](examples/) | Example implementations (Docker sandbox, RFP Responder, Video Automation) |
| [`docs/contributing/ui-style-guide.md`](contributing/ui-style-guide.md) | Contributor default for UI added to tools in this repo |
| [`examples/rotary-club-operations/`](../examples/rotary-club-operations/) | Rotary-only example of generic club-operations skills; Rotary is not in the core registry |
| [`docs/examples/cross-model-review-setup.md`](examples/cross-model-review-setup.md) | Beginner walkthrough: machine identities, Gemini key options, and vault-backed CI for cross-model review |

---

*This document is maintained by the NoéMI Project team at NewPush.*

*For the internal master reference including pricing, competitive analysis, and go-to-market strategy, see the internal project documentation.*
