# Contributing to Project NoeMI Agents

Project NoeMI is both a public reference architecture and an agent specification library. Contributions should strengthen that dual role: the docs should tell the truth, and the runnable examples, generators, and tests should support that truth.

## Before You Change Anything

Read the repo contract first:

1. [AGENTS.md](AGENTS.md)
2. [README.md](README.md)
3. [docs/PROJECT_REFERENCE.md](docs/PROJECT_REFERENCE.md)
4. [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)
5. [docs/DECISION_LOG.md](docs/DECISION_LOG.md)

If you are changing a specific area, read the closest guide too:

- Builder path: [docs/examples/builder-first-30-minutes.md](docs/examples/builder-first-30-minutes.md)
- Docker path: [docs/examples/docker-agent-home.md](docs/examples/docker-agent-home.md)
- Secret handling: [docs/tool-usages/secure-secret-management.md](docs/tool-usages/secure-secret-management.md)
- Client security framing: [docs/PHASE_ZERO_SECURITY_BASELINE.md](docs/PHASE_ZERO_SECURITY_BASELINE.md)
- UI on a tool: [docs/contributing/ui-style-guide.md](docs/contributing/ui-style-guide.md)

## Security Rules

- Never ask for secrets in chat or in issue comments.
- Never commit real credentials, `.env` secrets, tokens, or copied vault values.
- Use Fetch-on-Demand patterns only:
  - `infisical run --env=dev -- <command>`
  - `op run --env-file=.env.template -- <command>`
- Treat `.env.template` and example `.env.example` files as inventories or vault-reference manifests only.

## Local Setup

From the repo root, use the preflight that matches your machine:

```bash
bash scripts/verify-env.sh --mode=builder
```

```powershell
powershell -ExecutionPolicy Bypass -File scripts/verify-env.ps1 -Mode builder
```

If you use Infisical for secret injection, link the clone to your own workspace once:

```bash
infisical login   # if not already authenticated
infisical init    # writes .infisical.json (untracked, per-clone)
```

`.infisical.json` holds a workspace ID and local environment mapping — no credential material — but it is org-specific, so it is gitignored rather than shared. Forks link their own vault; without it, `infisical run` cannot resolve a project.

Then run:

```bash
node scripts/generate_all.js
npm run validate
```

If your change touches Docker examples or runtime-facing stack behavior, also run:

```bash
npm run test:e2e
```

If Docker is unavailable in your environment, call that out in your PR instead of claiming the smoke suite passed.

## What to Regenerate

Run `node scripts/generate_all.js` when you change any of the following:

- `AGENTS.md`
- `agents/`
- `skills/`
- `mcp-protocols/`
- `mcp.config.json`
- `templates/context/GEMINI.template.md`
- `templates/context/CLAUDE.template.md`
- generator helper logic in `scripts/`

Generated outputs are committed to the repo. CI checks that `GEMINI.md` and `CLAUDE.md` stay the `@AGENTS.md` pointer (Decision [2026-09-22-0001]).

## Validation Expectations

The canonical fast gate is:

```bash
npm run validate
```

That runs:

- the repository audit
- the Biome linter for JavaScript and TypeScript (`npm run lint`)
- contract tests
- generator determinism checks
- golden fixture checks
- example smoke checks

Use `npm test` directly only when you intentionally want the test suite without the audit wrapper.

CI also lints the illustrative Python paths with [ruff](https://docs.astral.sh/ruff/) (`ruff.toml`). To run it locally, use `pipx run ruff check .` or any installed `ruff`.

Formatting is configured (`biome.jsonc`, `ruff.toml`) but not enforced yet. A one-time reformat is scheduled for after in-flight branches land, so do not run `npm run format` across the repository in a feature PR.

If you intentionally change generated-context sections, refresh the golden fixtures with:

```bash
npm run test:update-fixtures
```

Then rerun:

```bash
npm run validate
```

## Contribution Guidelines by Area

### Docs

- Keep `docs/PROJECT_REFERENCE.md` as the canonical public narrative. Its stamp is `**Edition YYYY.MM.DD**` (a published CalVer tag), not SemVer or a month name. Update the story when it drifts; the audit fails if the stamp lags the latest tag by more than 45 days.
- Keep `docs/REQUIREMENTS.md` as current implementation truth, not a stale drift graveyard.
- Keep `docs/DECISION_LOG.md` focused on durable decisions, not temporary work notes.
- Prefer buyer-safe, diagnostic language in Phase 0 content. Do not turn repo docs into sales collateral.

### Personas and Generators

- All personas must keep the required headings:
  - `Role`
  - `Tone`
  - `Capabilities`
  - `Mission`
  - `Rules & Constraints`
  - `Boundaries`
  - `Workflow`
  - `External Tooling Dependencies`
  - `Audit Log`
- Keep Gemini and Claude generator behavior aligned unless there is a deliberate, documented reason to diverge.

### Examples

- Examples should reflect the documented security and governance model.
- Do not introduce local `.env` parsing logic.
- Use runtime env access (`process.env`, `os.getenv()`), not checked-in secrets or dotenv loaders.
- Historical Python examples may remain, but do not present them as the recommended first path for new builders.

## Branching Model

### Branch Naming

For comprehensive branch naming rules (types, format, examples), see the **[Branch Naming](docs/DEV_AGENT_PROMPT.md#branch-naming)** section in `docs/DEV_AGENT_PROMPT.md` — the fleet-wide canonical reference. Quick summary: use `<type>/<area>-<slice>` with lowercase and hyphens only (no dots, no underscores, no spaces).

### Promotion order

Branches form an ordered **promotion line**, declared in
[`docs/branch-model.json`](docs/branch-model.json). Today it is `develop → main`; a `staging`
or release line can be inserted later by editing that list, and the rules below do not change
when it is — they are written in terms of a branch's *position*, not its name.

**Where a pull request may point:**

1. A pull request may target the **lowest trunk** (`develop`), or a **registered integration
   branch** listed in the branch model.
2. A trunk above the lowest accepts a pull request **only from the trunk directly below it**.
   That is the promotion step, and it is the only way work moves up the line.
3. No contributor pull request targets a trunk above the lowest. Today that means never
   `main`; once a `staging` line exists it will also mean never `staging`, with no change to
   this rule.
4. An unregistered branch is not a valid target. A long-lived branch that collects work must
   be registered, because an unregistered one carries none of the controls of the trunk it
   will eventually merge into.

`Require valid PR target` enforces 1–4. `Require develop source` separately enforces that the
release line is entered only from `develop` — that gate governs a pull request's *source*,
this one governs its *target*, and they are deliberately kept apart.

### Registered integration branches

Some groups — a student cohort, a client team — collect work on a long-lived integration
branch and promote it as one reviewed unit. Those branches are declared in
[`engagements/`](engagements/), which records what differs for that group and which
mainline-parity controls are in force. **If an engagement profile names you, it lists the
rules that differ for you; everything it does not name still applies.**

### The trunks

- **`develop`** — lowest trunk and integration branch. Feature, fix, and docs PRs target `develop` unless an engagement profile places you on a registered integration branch. Reviews land here.
- **`main`** — release branch. Only `develop` is promoted into `main`. Branch protection:
  - **PR required** — no direct pushes to `main` for anyone (including admins and bots; `enforce_admins` is on).
  - **`check-source-branch` required** — the `Require develop source` workflow must pass; the promotion PR head must be `develop` (never weaken this gate).
  - **Approvals on main optional** — default is zero (work was already reviewed on `develop`). Operators may set `MAIN_REQUIRE_APPROVALS=1` when applying protection if they want one review on the release PR.
  - **Allow auto-merge** is enabled so maintainers can arm `gh pr merge --auto` on the promotion PR once checks pass.

When opening a pull request:

1. Branch from `develop` — or from your registered integration branch if an engagement profile places you on one — and keep it current to avoid conflicts on generated files (`CLAUDE.md`, `GEMINI.md`, golden fixtures).
2. Set the PR base branch to `develop`, or to your registered integration branch — never `main`. Both the target rule and the develop-source gate are enforced by CI.
3. Maintainers promote with a `develop` → `main` PR (not a direct push), for example:

```bash
gh pr create --base main --head develop --title "Release: promote develop to main"
gh pr merge --auto --merge   # arms auto-merge once required checks are green
```

`PROMOTE_TOKEN` (a PAT or the `noemi-agent` app token) is only needed if you later require privileged status-check re-runs on the promotion PR that `GITHUB_TOKEN` cannot perform. With the default main rules (PR + `check-source-branch` + validate suite, all of which fire on `pull_request`), no extra secret is required.

Apply or refresh protection (admin credentials):

```bash
bash scripts/setup-branch-protection.sh
# optional: also require one approval on main PRs
MAIN_REQUIRE_APPROVALS=1 bash scripts/setup-branch-protection.sh
```

If you accidentally open a PR against `main`, retarget it via the GitHub UI (Edit → Base branch) or:

```bash
gh pr edit <num> --base develop
```

### Fork pull requests

External contributors open PRs from a fork. GitHub withholds Actions
variables from `pull_request` on those PRs, so the required **AI Review
(advisory)** check does not run until a maintainer adds the `ai-review`
label **once**. After that:

- later commits (including "Update branch") re-run the advisory automatically
- the unprivileged "AI Review (fork notice)" check may warn; it is **not**
  required and must not be treated as a merge blocker
- a human still approves and merges

See [`docs/AI_REVIEW_GOVERNANCE.md`](docs/AI_REVIEW_GOVERNANCE.md) § Fork Pull
Requests.

## Pull Request Expectations

Every PR should explain:

- what changed
- why it changed
- which audience path it affects:
  - Client / Buyer
  - MSP / MSSP
  - Builder / Accelerator
- what validation was run
- whether Docker smoke validation was run, skipped, or not applicable

If you changed docs, examples, generators, or repo contracts, include enough context for a reviewer to see how the change aligns with Project NoeMI's reference-architecture role.

## Commit Style

Use short, descriptive commit subjects. The repo commonly uses prefixes like:

- `docs(...)`
- `feat(...)`
- `fix(...)`
- `ci(...)`
- `test(...)`

## When in Doubt

Favor the option that makes the repository more truthful, more secure, and easier to validate.
