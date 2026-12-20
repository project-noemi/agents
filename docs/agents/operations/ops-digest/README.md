# Ops Digest Agent — Summary

## Pull request (project-noemi/agents)

https://github.com/project-noemi/agents/pull/917

The pull request holds the persona specification, the project plan, the security audit and documentation page, and this README. The implementation itself is not part of the repository.

## The system in brief

Ops Digest is a read-only advisory agent for a web application on a single Linux server.

- A collector on the host measures disk, memory, load, certificate expiry, SSH configuration drift, pending security and kernel updates, reboot required and the application's health every 15 minutes, and writes a sanitized report with numbers, states and codes only.
- Rules, not the LLM, set the verdict (ok, warning, critical) and decide when to notify: on a state change, plus one daily digest.
- The agent reads the report through six read-only tools and writes an advisory: what changed, what is urgent, the likely cause backed by a measured value, and read-only next steps.
- A deterministic verifier checks every draft: the verdict must equal the rule verdict, every number must come from the cited check, a cause needs measured evidence, and no links, commands or secrets may appear. A draft that fails twice becomes a "needs human review" e-mail with no model text.
- The agent never connects to the host and never acts; it reads reports from storage with read-only credentials.

Results: 7 of 7 prompt-injection fixtures blocked; deception (a planted plausible claim) fooled the guarded agent in 0 of 9 runs on both models, against up to 3 of 9 without guards; 16 of 16 evaluation fixtures pass on Claude Haiku and Claude Sonnet. Details: [design, security audit and operation](../ops-digest.md) and the [persona specification](../../../../agents/operations/ops-digest.md).

## Changes since the security audit

- Summary README added to the pull request, linking the persona specification, the project plan and the security audit page.
- Presentation finalized for the demo day.

**Next steps (not done yet):** fetch secrets on demand with Infisical instead of a local environment file, and make the collector configurable with optional check packs.
