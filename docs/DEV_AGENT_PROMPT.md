# DEV_AGENT_PROMPT — project-noemi/agents

> **Agent specification library** and reference architecture for Project NoéMI. Defines AI agent personas, MCP integrations, governance frameworks, and value lenses as Markdown. External orchestrators (Antigravity CLI, Claude Code, Codex, Grok Build, T3 Code, n8n, LangChain) consume generated context files. Node.js 24+ tooling with contract tests, golden-fixture tests, and E2E tests.

---

## 1. Orientation — Read the Docs

Before touching any file, read and internalise:

| Document | Why |
|----------|-----|
| `CLAUDE.md` | Generated context file — architecture, commands, conventions |
| `AGENTS.md` | Master agent registry and composition rules |
| `docs/REQUIREMENTS.md` | Functional and non-functional requirements |
| `docs/METHODOLOGY.md` | The NoéMI methodology (4D framework) |
| `docs/GOVERNANCE.md` | Governance model for agent specifications |
| `docs/AGENT_TEMPLATE.md` | Canonical template — all agents must follow this structure |
| `docs/PROJECT_REFERENCE.md` | Cross-project reference links |
| `docs/PHASE_ZERO_SECURITY_BASELINE.md` | Security baseline requirements |
| `CONTRIBUTING.md` | Contribution guidelines |
| `mcp.config.json` | Active MCP protocol configuration |
| `package.json` | Scripts: `test`, `test:contracts`, `test:golden`, `test:e2e`, `validate`, `audit` |

### Tech Stack

- **Node.js 24+** (see `.node-version`)
- **CommonJS** modules (`"type": "commonjs"`)
- **node:test** built-in test runner (no Jest/Mocha)
- **Markdown** as the primary "code" — agent specs, MCP protocols, value lenses
- **1Password CLI** (`op run`) and **Infisical** for secrets injection
- **Context generation pipeline**: templates + `mcp.config.json` → `scripts/generate_*.js` → `GEMINI.md` / `CLAUDE.md`

### Key Patterns

- **Specs are Markdown**: `agents/` contains domain-organized agent specifications
- **MCP protocols**: `mcp-protocols/` — one `.md` per integration (Slack, Gmail, Google Suite, n8n, etc.)
- **Value lenses**: `value-lenses/` — perspective filters agents apply (balanced-enterprise, care-continuity, performance-efficiency)
- **Skills**: `skills/` — reusable task definitions composed into agent workflows
- **Generated files**: `GEMINI.md` and `CLAUDE.md` are **generated** — never edit directly
- **Templates**: `templates/context/` contains source templates for generation
- **Secrets**: Never hardcode. Use `op run --env-file=.env.template` or `infisical run`
- **Golden fixtures**: `tests/fixtures/` contains expected output snapshots — update via `npm run test:update-fixtures`

---

## 2. Plan — Write a Plan

Before writing code, create a plan in `docs/IMPLEMENTATION_PLAN.md`:

1. **What** — the new agent, MCP protocol, value lens, or tooling change
2. **Specification compliance** — does it follow `docs/AGENT_TEMPLATE.md`?
3. **Governance impact** — does `docs/GOVERNANCE.md` need updating?
4. **Test impact** — which test suites are affected (contracts, golden, E2E)?
5. **Generation impact** — does `mcp.config.json` need updating? Will `GEMINI.md`/`CLAUDE.md` change?
6. **Cross-project impact** — does this affect `project-noemi/website` or other consumers?

---

## 3. Documentation — Write User Docs First

- Agent specs **are** documentation — write them to the canonical template format
- Update `AGENTS.md` when adding/removing/renaming agents
- Update `docs/REQUIREMENTS.md` if adding new functional requirements
- Update `docs/DECISION_LOG.md` with rationale for significant changes
- Update `docs/CLARIFICATIONS.md` for resolved ambiguities
- MCP protocol docs must include: purpose, authentication method, available tools, example usage

---

## 4. Tests — Write Tests First

### Test Suites

```bash
npm test                    # All tests (contracts + golden + examples)
npm run test:contracts      # Contract + generator tests
npm run test:golden         # Golden fixture snapshot tests
npm run test:examples       # Examples smoke tests
npm run test:e2e            # End-to-end tests
npm run validate            # audit + all tests
npm run validate:full       # validate + E2E
```

### Contract Tests (`tests/contracts.test.js`)

- Verify all agent specs have required sections from `AGENT_TEMPLATE.md`
- Verify all MCP protocols have required fields
- Verify `mcp.config.json` references existing protocol files

### Golden Fixture Tests (`tests/golden-fixtures.test.js`)

- Compare generated output against `tests/fixtures/` snapshots
- Update fixtures: `npm run test:update-fixtures` (review diffs carefully)

### Generator Tests (`tests/generators.test.js`)

- Verify `generate_gemini.js` and `generate_claude.js` produce valid output
- Test with various `mcp.config.json` configurations

---

## 5. Code — Write the Code

### Agent Specification Rules

- **Follow `docs/AGENT_TEMPLATE.md` exactly** — required sections are non-negotiable
- Required: Role, Tone, Capabilities, Mission, Rules & Constraints, Boundaries, Workflow, Audit Log, External Tooling Dependencies
- Optional: Tool Usage, Output Format, Journal, Files of Interest
- Place in `agents/{domain}/` — create domain directory if new

### MCP Protocol Rules

- One file per integration in `mcp-protocols/`
- Must document: purpose, auth method, available tools, example usage
- Register in `mcp.config.json` with `enabled: true/false`

### Script Rules

- All scripts in `scripts/` — no inline build logic
- Use `node:` built-in modules where possible
- Read config from `process.env` — no `.env` file parsing
- `generate_*.js` scripts must be idempotent

### Value Lens Rules

- Follow `value-lenses/LENS_TEMPLATE.md` structure
- Place in `value-lenses/`
- Document trade-offs explicitly

---

## 6. Test the Code — Verify Everything

```bash
npm run audit              # Repository structure audit
npm run validate:full      # Full validation (audit + tests + E2E)
node scripts/generate_gemini.js   # Regenerate GEMINI.md
node scripts/generate_claude.js   # Regenerate CLAUDE.md
git diff GEMINI.md CLAUDE.md      # Review generated changes
```

- All tests must pass before PR
- Generated files (`GEMINI.md`, `CLAUDE.md`) must be committed if changed
- Run `npm run audit` to verify repo structure integrity

---

## Branch Workflow

```
feature/* ──► develop ──► main
```

- All work on `feature/*` branches off `develop`
- PR to `develop` for review
- `develop` → `main` via PR only (enforced by CI)
- After merging to `main`, regenerate context files and verify

### Branch Naming

**This prompt is the fleet-wide canonical reference for agent branch naming.** Product repos SHOULD mirror or link to this section in their own DEV/AGENTS documentation.

All contributor branches (features, fixes, docs, refactors) MUST follow the pattern:

```
<type>/<area>-<slice>
```

#### Naming Rules

- **Lowercase only** — no uppercase letters
- **Hyphens in the slice** — use hyphens to separate words within the slice portion
- **No dots** — dots in branch names are rejected by some CI pipelines (e.g., CRM `branch-hygiene`)
- **No underscores preferred** — hyphens are the standard word separator
- **No spaces** — use hyphens instead
- **No dates** — avoid embedding dates like `2024-09-14`
- **No owner names** — branch names identify work, not people
- **No ticket-only names** — use descriptive area and slice, not just `feat/issue-123`
- **One slice per branch** — avoid ever-growing mega-branches; create focused branches for each logical change

#### Valid Types

Standard types (align with Conventional Commits):
- `feat/` — new features
- `fix/` — bug fixes
- `refactor/` — code restructuring without behavior change
- `docs/` — documentation updates
- `chore/` — maintenance tasks (dependencies, build scripts, etc.)
- `spike/` — exploratory or proof-of-concept work

Existing automation prefixes remain valid where those workflows create them (they must still avoid dots in the slice):
- `sync/upstream-*` — upstream synchronization
- `claude/*` — Claude-initiated agent work
- `doc/*` — documentation automation
- `cursor/*` — Cursor Cloud Agent work; use the `cursor/` prefix without session-specific identifiers.

#### Examples

Good branch names:
- `docs/map-2-0-requirements` (not `docs/map-2.0-requirements` — no dots!)
- `feat/campaigns-cp2-send-pipeline`
- `fix/users-list-team-scope`
- `refactor/auth-token-validation`
- `chore/upgrade-node-24`

Bad branch names:
- `docs/map-2.0-requirements` ❌ contains a dot
- `feat/marketing-consent` ❌ mega-branch pattern (scope too broad)
- `Fix/Users-List` ❌ uppercase letters
- `feat/update_readme` ❌ underscore instead of hyphen
- `john/new-feature` ❌ owner name in branch
- `feat/123` ❌ ticket-only name

#### Target Branch

Contributor PRs MUST target **`develop`** (or a registered integration branch per `docs/branch-model.json` if you are part of an engagement). **Never target `main`** except for the scheduled `develop → main` promotion (position-based trunks, Decision [2026-09-11-0001]).

### Develop-Only Merge Invariant (MANDATORY)

Per Decisions [2026-07-03-0001] and [2026-07-07-0002] in `docs/DECISION_LOG.md`, **`develop` is the ONLY valid PR source into `main`**. This applies to automation as well as humans:

- All automation PRs — governed session branches (`claude/*`), upstream-sync branches (`sync/upstream-*`), doc-uplift branches (`doc/*`) — MUST target `develop`, never `main`.
- `main` is reached exclusively through a periodic `develop → main` release PR (scheduled routine responsibility, weekly by default).
- The `require-develop-source` CI gate (`.github/workflows/require-develop-source.yml`) will fail any PR into `main` whose head is not `develop`; PR #266 was superseded (see Decision [2026-07-05-0012]) because automation building from `main` produced unmergeable work.
- If you run `gh pr create` from an automation session, pass `--base develop`. Never `--base main`.

### Machine-Identity PR Authorship (MANDATORY)

Per the Product Owner directive of 2026-08-03 (Decision [2026-08-03-0002], Requirement §7; canonical runbook `docs/MACHINE_IDENTITY.md`), agent-initiated PRs MUST be authored by the `noemi-agent` machine identity — never with a human's credentials, which would make the PR unreviewable by that human (GitHub blocks author self-approval):

- Where `gh` and a vault CLI are available, open PRs via `bash scripts/agent-gh.sh pr create ...`.
- In containerized or remote sessions without `gh`, use `node scripts/agent-pr.js` (resolves `AGENT_GH_TOKEN` from process memory and speaks to the REST API directly). Cross-org producer calls use `AGENT_GH_TOKEN_CLASSIC` only when `AGENT_GH_USE_CLASSIC=1` (no fallback).
- Both paths verify the token against `AGENT_GH_EXPECTED_LOGIN` and refuse to act as any other account. If no machine-identity token resolves, STOP and surface the gap to the human — never fall back to opening the PR with human credentials.
- Approving remains a human-only act. Merging remains a human-only act for `noemi-agent` / `noemi-reviewer`. The sole sanctioned exception is `noemi-release-bot` auto-merging `develop → main` promotion PRs opened by `.github/workflows/release.yml` (Decision [2026-08-14-0002], `docs/MACHINE_IDENTITY.md`).


### PR Finalization — the Merge Gate (MANDATORY, Decision [2026-08-17-0002])

You never merge, and you never bypass. After opening the PR, run the gate and
obey its verdict:

```bash
AGENT_GH_TOKEN=... GITHUB_REPOSITORY=project-noemi/agents \
  node scripts/pr-merge-gate.js --pr <N> --poll
```

| Verdict | What you do |
|---|---|
| `WAIT_CHECKS` | Nothing — `--poll` handles it. This includes waiting for the per-stage AI review checks (`AI Review (all gates)`) on the head commit; auto-merge is never armed without them. |
| `RETRIGGERED` | The review was missing (e.g. a GitHub outage); the gate close/reopened the PR to re-fire it. Keep polling. |
| `REMEDIATE` | The review verdict is failing. You get **exactly one** fix round: address the findings at their **root cause** — you may NOT delete or weaken any test, assertion, or check to pass (Mender rules, `agents/coding/mender/core.md`). Push, then re-run the gate **with `--remediation-attempted`**. |
| `ARMED_AUTOMERGE` | Stop. The review verdict passed, all four AI review stages passed for the head commit, and checks are green; auto-merge is armed; a human code-owner approval completes the merge. Report the PR as ready in your summary. |
| `DRAFT_HELD` | Stop, whatever the checks say. The PR is a **draft the machine identity did not author**, so the gate declined to act on it *at all* — it will not reopen it, will not order commits onto it, will not file an issue against it, and will not take it out of draft. Draft is the author's not-ready signal and it outranks you. Report the verdict and name the author who must mark it ready. Do **not** mark it ready yourself even if your credentials allow it: that is exactly the automation-overrides-a-human move this verdict exists to prevent. If your own PRs keep landing here, the cause is the `AGENT_GH_TOKEN` injection gap (Clarification [2026-08-09]) — your PR is authored by a human account instead of `noemi-agent`; injecting the token makes your drafts bot-authored and this verdict stops occurring. |
| `ESCALATED` | Stop. The gate filed a `doc-run-escalation` issue. Do not retry, do not merge, do not work around it. |
| `PR_CLOSED` | Stop. A human closed the PR — that closure is a decision, not an outage. Never reopen it. |
| `ALREADY_MERGED` | Stop. Nothing left to do. |

Rationale: your merges previously happened by admin bypass with zero approvals
and no review verdict consulted — the Admin Override Watch flags every such
event. The gate converts your finish into a governed one: passing review +
green checks + a human approval.

### Pushing to a Branch Others Also Write To

An open PR branch can gain commits you did not write: a remediation session started from the reviewer's drafted fix request, a fix round, or a human's fix. A push that ignores them deletes their work without a trace in the PR. Before every push to an open PR branch:

1. Fetch and compare: `git fetch origin <branch>`, then `git log HEAD..origin/<branch>`.
2. If the remote has commits your work does not include, build on them (rebase or merge onto them) instead of overwriting them. Where your work replaces one of them, keep anything it covers that yours does not, and say in the PR thread what was replaced and why.
3. Never `git push --force`. When a history rewrite is unavoidable on a branch outside a stack, pin the lease to the exact remote head you inspected in step 1: `git push --force-with-lease=<branch>:<inspected-sha>`. A bare `--force-with-lease` compares against whatever the last fetch recorded, so a fetch made after your inspection, by you or by an editor in the background, silently widens it. A rejected lease means someone pushed since you looked: fetch and start again at step 1. Stacked branches keep using `gh stack sync` or `gh stack rebase` (below).

### Native GitHub stacked PRs

Never use Graphite or the `gt` CLI. Stacked work uses standard git plus `gh`, or GitHub's native stacked pull requests (`gh stack`). The stack trunk in this repository is `develop`, not `main`. Install the official extension with `gh extension install github/gh-stack` only if you are using `gh stack`; the GitHub website and ordinary git plus `gh` also work. Agents do not merge or approve pull requests.

1. Detecting a stack: the GitHub stack UI, a "Stack:" note in the PR body, or sequential PRs whose bases are each other's branches.
2. Never merge a child PR into its parent branch. The landing target is always `develop`. Never change a PR's base by hand.
3. Stacks land from the bottom up into `develop`, through GitHub's native stack merge or the merge queue. Do not use Graphite or a Graphite merge queue.
4. If an upper PR is ready first, leave it open until everything below it has landed.
5. After anything lands on `develop`, run `gh stack sync` (or rebase the remaining branches onto `develop` with standard git and update the PRs with `gh`). Then `gh stack submit` if you are using the extension. Do not run `gt sync`, `gt restack`, or `gt submit`.
6. To fix a lower PR, commit on that branch (or use `gh stack modify`), then `gh stack sync` and `gh stack submit` if you are using the extension. Do not use `gt modify`. Do not run `git push --force`; if a rebase is needed, use `gh stack sync` or `gh stack rebase` rather than a manual force-push.
7. Keep stacks to 3–5 PRs of about 500 changed lines each. Split larger plans into several short stacks.
8. Ship-together notes must say "Ship together with #N. Merge from the bottom up into develop", never "Merge with #N".
9. Run the AI reviewer once per revision (or on demand), not on every push.
