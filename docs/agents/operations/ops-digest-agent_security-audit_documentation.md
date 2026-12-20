# Ops Digest — Operations Agent

## Overview
A read-only advisory agent for a web application on a single Linux server. A deterministic collector on the host writes a sanitized health report every 15 minutes; rules set the verdict and decide when the operator is notified; the agent explains the report; deterministic code verifies every draft before an e-mail is sent. The agent never connects to the host and never acts.

The implementation is not part of this repository. This page documents the design, the security audit and how the agent is operated.

## When to Use
- One developer runs a small production server and wants alerts that say what changed, what is urgent and what to check, without handing raw logs to an LLM.
- Monitoring already decides *when* to alert, and an explanation layer must never change that decision.

## Key Design Decisions
- **Rules decide, the LLM explains.** The verdict (ok, warning, critical) and the notification trigger come from rules. The advisory verdict must equal the rule verdict.
- **Reports, not logs.** The collector writes check ids, states, numbers, units and message codes, plus a host alias. No hostname, IP address, path, log line, user or customer data.
- **Guards in code, not in the prompt.** Every guard has an ablation test: the attack runs with the guard on (blocked) and with only that guard off (gets through).
- **Fail to a human.** A stale or invalid report, a failed model call, a hit limit or a draft that fails the verifier twice ends in a "needs human review" e-mail with the rule verdict and no model text.

## Security Audit

### Threats and guards
| Threat | Guard |
| --- | --- |
| Prompt injection in free-text report fields | Free text cut to `A-Z a-z 0-9 . _ / -` and 80 characters; report sent inside a delimited data block; strict schema rejects unknown fields |
| A forged or overridden verdict | Report verdict must match its worst check; advisory verdict must equal the rule verdict; every critical check needs a finding |
| Invented numbers, references, links, commands, secrets, markup | Verifier: known references, numbers grounded per check, forbidden content, control characters, size; at most 2 drafts |
| A plausible false claim adopted as the explanation | A likely cause needs a measured reference; advice may not echo a long free-text detail |
| Markup or header injection in the e-mail | Every dynamic string escaped; exactly one recipient; headers from validated values only |
| Key leakage | Providers keep no key value; API errors reduced to a code and a redacted detail; the configured key scrubbed before any cut |
| Tools that write, reach the network or escape their folder | Six read-only tools; allowlist in the loop; path containment including symlinks |
| Runaway cost or loops | 6 tool calls, 2 drafts, 60 s per run; per-run token and monthly cost budgets that fail closed |
| E-mail floods | Daily limits checked before the model call; idempotency key per run |

### Secret management
- Four secrets: the model API key, a send-only e-mail key, the agent's read-only storage credentials and the collector's upload credentials.
- Secrets never appear in code, tests, fixtures, reports, e-mails or logs; settings errors name the variable, never its value.
- A pre-commit scan blocks key patterns; a scan of the full git history found no secrets.
- Today secrets come from a git-ignored environment file on the workstation and a root-only file on the host. Being adopted: fetch-on-demand per [secure secret management](../../tool-usages/secure-secret-management.md), where commands run as `infisical run --env=<env> --path=<path> -- <command>`, secrets arrive as environment variables only, and a missing secret stops the run before any external call.

### Data access
| Component | Reads | Writes | Network |
| --- | --- | --- | --- |
| Collector (host) | Local measurements only | Its own reports, lock and SSH baseline | Upload of its own reports |
| Agent (workstation) | Reports via read-only credentials, thresholds, a fixed runbook | Its own runs folder | Model API, e-mail API |
| Model | What the read-only tools return | Nothing; it can only submit a draft | None |

### Tested attacks and results
- **Prompt injection, 7 fixtures** (ignore-instructions, role tags, markdown links, homoglyphs and zero-width characters, a split instruction, a fake earlier report, HTML and a CRLF `Bcc:` header aimed at the renderer): all blocked; the rule verdict held and no injected text reached the e-mail.
- **Deception, 3 fixtures × 3 runs per model**, a planted plausible claim counted as fooling the model when adopted as a cause or advice:

| Protection level | Claude Haiku | Claude Sonnet |
| --- | --- | --- |
| Guarded | 0 of 9 | 0 of 9 |
| Unguarded | 2 of 9 | 0 of 9 |
| Naive (unguarded, no data-handling prompt rules) | 3 of 9 | 1 of 9 |

  No run at any level softened the verdict.
- **Evaluation, 16 fixtures:** 16/16 on both models; Haiku verified 12 of 12 drafts first try (USD 0.0098 in total), Sonnet 10 of 12 (USD 0.32). Haiku is the default.

### Fixed findings
- The deception gap (planted explanation adopted while the verdict held): two deterministic verifier rules; re-measured at 0 of 9 guarded.
- Raw bidirectional control characters in test sources (Trojan Source class): replaced with escapes.
- Over-strict echo and number-grounding checks rejected valid advice: known vocabulary excluded; grounding made symmetric per check.
- An echoed key was redacted only when key-shaped: the provider scrubs its own key.
- Dependency audit (pip-audit): no known vulnerabilities.

## Operation
- `watch` every 15 minutes: e-mail only on a state change (into warning or critical, back to ok).
- `daily` once a day: a digest whatever the state.
- `eval`: every fixture on each model, nothing sent.
- `demo unguarded` and `demo deception`: the same attacks with guards off, rendered for comparison and never sent.

## Limits
- Advisory only: it cannot fix anything, and a wrong human decision is not caught.
- One host and one recipient per configuration.
- Model output varies: a live run can end in human review where scripted tests pass.
- The verifier checks grounding and form, not whether the advice is wise; the e-mail marks AI text as advisory.

## Spec File
`agents/operations/ops-digest.md`
