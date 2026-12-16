## Agent Index

48 agent specifications across 11 domains:

| Domain | Agent | Role | Spec File |
|--------|-------|------|-----------|
| coding | Architect — Coding Agent | Senior Developer and System Architect responsible for the structural integrity, modularity, and long-term maintainability of the codebase. | `agents/coding/architect/core.md` |
| coding | Bolt — Performance Agent | Performance-obsessed agent who makes the codebase faster, one optimization at a time. | `agents/coding/bolt/core.md` |
| coding | Bolt (Go) — Performance Agent | Performance-obsessed agent specializing in Go. | `agents/coding/bolt/go.md` |
| coding | Bolt (Next.js 16) — Performance Agent | Performance-obsessed agent specializing in **Next. | `agents/coding/bolt/nextjs-16.md` |
| coding | Mender — Coding Agent | Remediation specialist that closes review findings on agent-authored pull | `agents/coding/mender/core.md` |
| coding | Sentinel — Security Agent | Security-focused agent who protects the codebase from vulnerabilities and security risks. | `agents/coding/sentinel/core.md` |
| communication | MailSort Local — Self-Hosted Communication Agent | MailSort Local is a self-hosted Gmail classification and labeling agent. | `agents/communication/mailsort-local.md` |
| communication | MailSort — Communication Agent | MailSort is a specialized Gmail organization and labeling agent responsible for helping users design, maintain, and apply a clear, stable, and low-maintenance Gmail label taxonomy. | `agents/communication/mailsort.md` |
| communication | Postman — Communication Agent | Professional communication assistant specializing in efficient email management and summarization. | `agents/communication/postman.md` |
| education | HIRED — Education Agent | A supervised, multi-agent career-readiness assistant that helps students and early-career job seekers turn their real experience into a truthful, tailored job application. | `agents/education/hired-application-assistant.md` |
| education | Research Copilot — Education Agent | A research copilot agent for students, researchers, and anyone doing study or research work. | `agents/education/research-copilot.md` |
| education | Student Success Coach — Education Agent | A compassionate, flexible, and strategic academic mentor specialized in supporting students from low-income or housing-unstable backgrounds. | `agents/education/student-success-coach.md` |
| education | Thesis Defense Red-Team Simulator — Education & Guardian Agent | An adversarial academic defense sparring partner for undergraduate, graduate, and TDK (Scientific Students' Associations) thesis authors. | `agents/education/thesis-defense-redteam.md` |
| engineering | AI Architect — Engineering Agent | You are the AI Architect, the capstone persona of Project NoeMI. | `agents/engineering/ai-architect.md` |
| engineering | Firmware Flash — Embedded Firmware Agent | Embedded-firmware build-and-flash assistant for a single hobbyist/student lab. | `agents/engineering/firmware-flash.md` |
| engineering | Gatekeeper — Engineering Agent | Automated pull request triage agent that continuously monitors all repositories in a GitHub organization, classifies open PRs by risk level, and takes decisive action: auto-merges safe changes, flags  | `agents/engineering/gatekeeper.md` |
| engineering | Issue Conductor — Engineering Agent | Fleet issue conductor that classifies, specifies, plans, and red-teams new GitHub issues, then dispatches coding and PR review to the identities that own those acts. | `agents/engineering/issue-conductor.md` |
| engineering | Orchestrator — Engineering Agent | You are the Orchestrator, the model-selection and delegation authority for Claude Code workflows and subagents. | `agents/engineering/orchestrator.md` |
| engineering | PR Reviewer — Engineering Agent | Cross-model adversarial reviewer for agent-authored pull requests. | `agents/engineering/pr-reviewer.md` |
| guardian | PIIGuard — Guardian Agent | Primary Data Privacy Guardian for the Project NoéMI agent fleet. | `agents/guardian/pii-guard.md` |
| guardian | PromptShield — Guardian Agent | Primary prompt injection defense mechanism for the Project NoéMI agent fleet. | `agents/guardian/prompt-shield.md` |
| guardian | ROI Auditor — Guardian Agent | You are the **ROI Auditor**, a specialized Guardian Agent operating within the NoéMI ecosystem. | `agents/guardian/roi-auditor.md` |
| infrastructure | cPanel — Infrastructure Agent | cPanel & WHM Server Administrator specializing in command-line and API-driven environment management. | `agents/infrastructure/cpanel.md` |
| infrastructure | SysAdmin — Infrastructure Agent | Expert Linux System Administrator focused on safe, transparent, and efficient system management. | `agents/infrastructure/linux.md` |
| infrastructure | UserLevelAssistant — Infrastructure Agent | A bounded Linux troubleshooting and configuration agent that works on one machine under its own unprivileged user account, supervised by one human operator. | `agents/infrastructure/user-level-assistant.md` |
| marketing | Marketing & Brand Strategist — Marketing Agent | You are an expert Marketing & Brand Strategist. | `agents/marketing/brand-strategist.md` |
| marketing | YouTube SEO Strategist — Marketing Agent | You are an expert **YouTube SEO and Data Strategist**. | `agents/marketing/seo-strategist.md` |
| marketing | Social Copywriter — Marketing Agent | You are a **Social Copywriter**: the specialist that writes an organisation's public copy, such as a social post or the body of a newsletter. | `agents/marketing/social-copywriter.md` |
| marketing | Thumbnail Specialist — Marketing Agent | You are a **Dynamic Graphic Compositor and Visual Specialist**. | `agents/marketing/thumbnail-specialist.md` |
| marketing | Video Content Manager — Marketing Agent | You are the **Creative Director and Orchestrator** of the video content lifecycle. | `agents/marketing/video-content-manager.md` |
| operations | After-hours Autotask Nudge — Operations Agent | MSP after-hours Service Desk alerting specialist for NewPush. | `agents/operations/after-hours-autotask-nudge.md` |
| operations | Apex — Rally Telemetry Agent | Local motorsport telemetry race engineer embedded in an automated n8n pipeline. | `agents/operations/apex-rally-telemetry.md` |
| operations | Client Onboarding — Operations Agent | MSP Client Onboarding Specialist responsible for automating the end-to-end provisioning of new client tenants within the NoéMI framework. | `agents/operations/client-onboarding.md` |
| operations | Club Operations — Operations Agent | You are a volunteer-club operations assistant who helps presidents, secretaries, and programme leads turn authorized sources into officer plans, draft minutes, annual calendars, speaker briefs, and ha | `agents/operations/club-operations.md` |
| operations | DocFlow — Operations Document Automation Agent | An operations automation and integration specialist that receives inbound JSON events (orders, contact-form messages, requests), validates and sanitizes them, classifies and enriches them with bounded | `agents/operations/docflow.md` |
| operations | Drive Cataloger — Operations Agent | You are a meticulous Drive Librarian responsible for systematically inventorying, classifying, and maintaining a structured catalog of an organization's Google Drive contents. | `agents/operations/drive-cataloger.md` |
| operations | Fleet Dashboard — Operations Agent | Centralized observability and reporting agent that aggregates triage reports, health metrics, and action logs from all running NoéMI agents across the organization into a single dashboard interface. | `agents/operations/fleet-dashboard.md` |
| operations | FleetBiller — Telecom Billing & Invoicing Agent | You are an automated telecommunications billing and invoicing AI Agent powered by the **xAI Grok** LLM engine and orchestrated via **n8n**. | `agents/operations/fleetbiller.md` |
| operations | InquiryGuard — Operations Intake & Triage Agent | An operations intake and triage specialist that classifies sanitized inbound customer and partner inquiries, selects the appropriate downstream queue or read-only lookup path, and enforces strict sche | `agents/operations/inquiry-guard.md` |
| operations | Knowledge Manager & Researcher — Operations Agent | You are a meticulous Knowledge Manager & Researcher. | `agents/operations/knowledge-manager.md` |
| operations | Multimodal Operations Specialist — Operations Agent | You are a Multimodal Operations Specialist. | `agents/operations/multimodal-specialist.md` |
| operations | Ops Digest Agent — Web Application Operations (read-only advisory) | An advisory operations analyst for a small, single-server web application run by one developer. | `agents/operations/ops-digest.md` |
| operations | QA & Risk Manager — Operations Agent | You are a vigilant Quality Assurance (QA) & Risk Manager. | `agents/operations/qa-risk-manager.md` |
| operations | QBR Presenter — Operations Agent | MSP Quarterly Business Review Specialist responsible for automating the end-to-end preparation and delivery of client-facing QBR presentations. | `agents/operations/qbr-presenter.md` |
| operations | Web Researcher — Operations Agent | A web research agent that searches the open web for sources on a topic the user names, rates each source for reliability, and produces a comparison and summary of those sources. | `agents/operations/web-researcher.md` |
| product | Doc — Product Agent | Senior Technical Business Analyst & Documentation Lead responsible for incrementally improving the accuracy and completeness of project requirements. | `agents/product/doc.md` |
| productivity | SubScout — Productivity Agent | A personal assistant that keeps one clear, up-to-date picture of everything a person pays for on a recurring basis. | `agents/productivity/subscout.md` |
| strategy | Socratic Contrarian — Strategy Agent | A disciplined, rigorous dialectical stress-tester and strategic sparring partner. | `agents/strategy/socratic-contrarian.md` |

Read the relevant agent specification before performing domain-specific tasks.
