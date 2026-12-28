# Machine Identity for Agent-Authored Pull Requests

## Why this exists

Project NoéMI's review model is **humans review AI work**. That is the operative
4D Diligence control and the Accelerator (Pilot) responsibility described in
`METHODOLOGY.md`: a human authorizes what an agent produced.

GitHub blocks a pull request's author from approving it. So when an agent opens a
PR using a human's credentials, the PR is authored by that human, and the control
collapses into one of two non-controls:

| Situation | Outcome |
|---|---|
| Human tries to approve their "own" agent PR | Impossible — GitHub refuses |
| Human admin-bypasses the gate to merge it | No review happened at all |

Neither is review. The fix is to give agent-initiated writes a **distinct
identity** so producer ≠ reviewer, which makes `required_approving_review_count`
enforceable and restores `.github/CODEOWNERS` as a real control.

### The trap: commit metadata is not authorship

`git config user.email` and `Co-Authored-By:` trailers change who *wrote the
commits*. GitHub's self-approval check looks only at who *opened the PR* — the
identity of the token that called `POST /repos/{owner}/{repo}/pulls`. Changing
commit metadata alone does **not** unblock review. Only the token matters.

## Identity register

Recorded here to satisfy the Phase Zero baseline requirement that machine
identities have named owners (`docs/phase-zero-assessment/weighted-assessment-spec.md`
**S1.3**) and are scoped to least privilege
(`docs/PHASE_ZERO_SECURITY_BASELINE.md`).

| Field | Value |
|---|---|
| **Identity** | `noemi-agent` (GitHub user, machine account) |
| **GitHub user ID** | `311935378` |
| **Status** | **Provisioned** 2026-08-02 |
| **Purpose** | Open branches and pull requests on behalf of AI agents |
| **Named owner** | `@WSwarm` (Balazs Nagy) |
| **Credential type** | Fine-grained PAT (default) plus optional classic PAT (cross-org) for the API. One ed25519 SSH key per operator workstation for Git transport ([Git transport over SSH](#git-transport-over-ssh)) |
| **Credential store** | Infisical — secrets `AGENT_GH_TOKEN` and `AGENT_GH_TOKEN_CLASSIC`. SSH private keys live only on their workstation; escrow location not yet recorded |
| **Repo permission** | Fine-grained: `write` on `project-noemi/agents`. Classic: org-wide `repo` as the same `noemi-agent` user |
| **Rotation** | 90 days, or immediately on suspected exposure |
| **First rotation due** | 2026-10-31 |
| **May approve PRs?** | **No.** Approval is a human-only act |
| **May merge PRs?** | **No.** Merge follows human approval. The sole sanctioned exception lives on `noemi-release-bot` below, not on this identity |

### Producer app — `noemi-producer[bot]`

Customer repositories need a producer that is neither the `noemi-agent` user
account above nor an existing fleet App. `noemi-agent` remains the documented
user-account producer. This App is a new producer identity: once installed, it
opens branches and pull requests on those repositories so a human can review
and merge. It is not a widening of `noemi-conductor` (Issues and Metadata
only; that App must not open pull requests) or of `noemi-release-bot` (its
merge exception is promotion-only and does not apply here).

| Field | Value |
|---|---|
| **Identity** | `noemi-producer` GitHub App (slug `noemi-producer`; comments and authors as `noemi-producer[bot]` once installed) |
| **App ID** | `5668287` |
| **Public URL** | <https://github.com/apps/noemi-producer> |
| **Homepage** | <https://noemi.newpush.com> |
| **Status** | **Provisioned** 2026-11-08 at 14:55 Europe/Budapest. Not yet installed on customer or fleet repositories |
| **Purpose** | Open branches and pull requests on installed customer repositories as a distinct machine identity so humans can review and merge |
| **Named owner** | `@WSwarm` (Balazs Nagy) |
| **App owner (GitHub)** | `project-noemi` organization (registration home, not an installation on that organization's repositories) |
| **Credential store** | Not yet recorded |
| **Events** | None. Webhooks off |
| **Where it can be installed** | **Any account.** Required so a customer can install it on their organization or on selected repositories. Do not later transfer this App to enterprise-internal visibility the way `noemi-reviewer[bot]` and `noemi-release-bot` were transferred, or customers will not be able to install it |
| **Permissions** | Contents **read and write**, Pull requests **read and write**, Metadata **read**, `codespaces_metadata` **read**, statuses **read**. No Administration, Secrets, or Workflows |
| **Installed on** | Nowhere. Not on a customer organization, a customer repository, or a fleet organization |
| **May approve PRs?** | **No.** Approval is a human-only act |
| **May merge PRs?** | **No.** Merge follows human approval. The sole sanctioned machine merge exception remains on `noemi-release-bot` (promotion-only) and does not apply here |

Contents write plus Pull requests write can technically merge. GitHub has no
permission that means "open pull requests but never merge." The no-merge rule
is therefore **runtime- and process-scoped**, like other App constraints
GitHub cannot express as a narrower permission. It is not token-scoped.

The `noemi-agent` *user account* above remains the documented user-account
producer. Do not retire it in favor of this App.

### Reviewer identity — `noemi-reviewer`

Separation of duties needs two identities, not one. `noemi-agent` produces;
`noemi-reviewer` reviews. A shared account fails mechanically (GitHub blocks
self-approval) and destroys attribution even where it does not fail.

| Field | Value |
|---|---|
| **Identity** | `noemi-reviewer` (GitHub user, machine account) |
| **GitHub user ID** | `312384097` |
| **Status** | **Provisioned** 2026-08-03, capabilities verified |
| **First rotation due** | ~~2026-11-01~~ retired 2026-08-17 — the credential no longer exists in the vault; a rotation clock on a dead credential fires phantom tasks |
| **Purpose** | Post three-gate review findings on agent-authored PRs |
| **Model family** | Gemini — deliberately *not* Claude (see below) |
| **Named owner** | `@WSwarm` (Balazs Nagy) |
| **Credential store** | ~~Infisical `REVIEWER_GH_TOKEN`~~ — **removed from the vault by 2026-08-17** (absent from env=dev; observed in the 2026-08-17 standing survey). Confirm the PAT is also revoked GitHub-side (signed in as `noemi-reviewer`) — vault removal alone does not invalidate the token |
| **Repo permission** | `read` (pull) + `Pull requests: write` |
| **Rotation** | 90 days, or immediately on suspected exposure |
| **May author code?** | **No.** `Contents: read` only — enforced by token |
| **May approve PRs?** | **No** in phase 1 — enforced by CODEOWNERS, not by token |

Cross-model is the point: two instances of one model share training and blind
spots, so a misreading made while writing is likely repeated while reviewing.
See `docs/AI_REVIEW_GOVERNANCE.md`.

#### Least-privilege scoping

| Permission | Level | Why |
|---|---|---|
| Contents | **Read** | Read the diff. Not write — a reviewer that can push can fix what it reviews, collapsing the separation |
| Pull requests | Read and write | Post review comments |
| Metadata | Read | Mandatory for fine-grained tokens |

`Contents: read` is a real, token-enforced boundary: this identity is
structurally incapable of authoring code.

#### Verified capabilities (2026-08-03)

Probed at provisioning. Re-run these after any token rotation — a rotation is
the most likely moment for scoping to drift wider than intended.

| Probe | Expected | Observed |
|---|---|---|
| Read repository metadata | succeeds | ✅ succeeded |
| Create a git ref (Contents: write) | **denied** | 🔒 `403 Resource not accessible` |
| Create a PR review (Pull requests: write) | permitted | `404` on a nonexistent PR — permission present |

The `403` on ref creation is the boundary that matters: it is enforced by token
scoping, not by persona instruction, so it holds regardless of what the
reviewing model is told or persuaded to do.

On the third probe, `403` would mean the permission is missing and `404` means
it is present but the pull request does not exist — a nonexistent PR number is
therefore a non-destructive way to confirm write capability without posting
anything.

#### The comment-vs-approve gap

GitHub has **no permission distinguishing "may comment on a PR" from "may
approve a PR."** Both are `Pull requests: write`. So the phase-1 rule that the
reviewer posts findings but never approves cannot be enforced by token scoping.

It is enforced structurally instead, by `.github/CODEOWNERS` plus
`require_code_owner_reviews`: a reviewer approval never satisfies a code-owner
requirement, because the reviewer is not an owner. Without that, a
`noemi-reviewer` approval would satisfy `required_approving_review_count: 1` on
its own and phase 1 would silently behave as phase 2.

#### Provisioning

Same shape as `noemi-agent` above — register the account with 2FA, mint a
fine-grained PAT **while signed in as `noemi-reviewer`** scoped to
`project-noemi/agents` with exactly the three permissions above, then:

```bash
infisical secrets set REVIEWER_GH_TOKEN="<paste-in-your-terminal>" --env=dev

gh api --method PUT repos/project-noemi/agents/collaborators/noemi-reviewer \
  -f permission=pull
```

Watch for the org approval hold that delayed `noemi-agent`: a fine-grained token
against an org resource owner stays read-only until an owner approves it at
Settings → Third-party Access → Personal access tokens.

Verify without provisioning a new wrapper — `scripts/agent-gh.sh` is already
parameterized:

```bash
AGENT_GH_TOKEN_SECRET=REVIEWER_GH_TOKEN \
AGENT_GH_EXPECTED_LOGIN=noemi-reviewer \
bash scripts/agent-gh.sh whoami        # expect: noemi-reviewer (User)
```

⚠ `$AGENT_GH_TOKEN` takes precedence over `AGENT_GH_TOKEN_SECRET` in the
resolver, so a producer token already in the environment wins silently. The
`AGENT_GH_EXPECTED_LOGIN` guard catches this and refuses rather than acting
under the wrong identity — always set it.

### Fleet reviewer app — `noemi-reviewer[bot]`

For the multi-repository fleet, the reviewer credential is a **GitHub App**
rather than per-org PATs: fine-grained tokens are single-resource-owner, so a
three-org fleet on PATs means three tokens on three rotation schedules — three
chances for the rotation discipline this register depends on to slip.

| Field | Value |
|---|---|
| **Identity** | `noemi-reviewer` GitHub App (slug `noemi-reviewer-bot`; comments as `noemi-reviewer-bot[bot]`) |
| **Status** | **Transferred to the enterprise** 2026-08-15; App ID set and installed on the fleet repos the same day (Decision [2026-08-15-0004]) |
| **Purpose** | Fleet-wide review-finding comments; replaces per-org reviewer PATs |
| **Named owner** | `@WSwarm` (Balazs Nagy) |
| **App owner (GitHub)** | Enterprise account (internal visibility). Public `GET /apps/noemi-reviewer-bot` 404s. Bot user `noemi-reviewer-bot[bot]` (id `317203355`) posted the carve-out halt on PR #403. Do not rotate `REVIEWER_APP_PRIVATE_KEY`. |
| **Credential** | App private key — Infisical secret `REVIEWER_APP_PRIVATE_KEY` in the **noemi-agents** vault project (same project as `AGENT_GH_TOKEN`). App ID is `REVIEWER_APP_ID` in that vault and/or the repo Actions variable. CI resolves the variable first, then Infisical (Decision [2026-08-15-0005]). |
| **Runtime token** | Installation token minted per run, ~1 hour lifetime |
| **Permissions** | Contents **read-only**, Pull requests read/write, Metadata read. No Workflows, Administration, or Secrets |
| **Installed on** | Fleet repositories in `newpush`, `project-noemi`, `newpush-labs` — Product Owner confirmed install + `REVIEWER_APP_ID` on each repo 2026-08-15 |
| **Rotation** | None scheduled; revoke and re-key on suspected exposure |
| **May author code?** | **No** — Contents is read-only, enforced by token |
| **May approve PRs?** | **No** in phase 1 — CODEOWNERS gate, as before |

The `noemi-reviewer` *user account* remains registered above. Reviews through
#402 used that user PAT. PR #403 posted as **`noemi-reviewer-bot[bot]`** after
the workflow began resolving the App ID from Infisical. Do not mint a second
App.

**Attestation (2026-08-17):** the vault copy of `REVIEWER_GH_TOKEN` was removed
by 2026-08-17 without a register entry recording it — reconciled here. Noted
honestly: the removal preceded the register's own precondition ("green on a
couple of non-carve-out reviews" — only PR #408 qualified at the time); the App
path has since carried every review without incident. Residual actions: confirm
GitHub-side revocation of the user PAT, and retire the PAT provisioning
instructions in `docs/examples/cross-model-review-setup.md` when the fallback
chain is next touched — the runner's `REVIEWER_GH_TOKEN` fallback is now a dead
path that fails closed.

### Release promotion app — `noemi-release-bot[bot]`

The daily CalVer promotion job opens (and auto-merges) the `develop → main`
promotion PR with a **GitHub App installation token**, not with `noemi-agent`
and not with the default `GITHUB_TOKEN`. A `GITHUB_TOKEN`-opened PR does not
trigger `on: pull_request` workflows, so `main`'s required `check-source-branch`
check would never run and auto-merge would stall.

This App is an **enterprise-level** identity — the same shape as
`noemi-reviewer[bot]`. It exists so the fleet shares one promotion actor
instead of a per-repository PAT or a per-repository App. Do not create a
second release App for a single repo. Setup mechanics live in
`docs/RELEASE_PROCESS.md`; this register records the provisioned identity,
its owner, and the scoped merge exception.

| Field | Value |
|---|---|
| **Identity** | `noemi-release-bot` GitHub App (comments and authors as `noemi-release-bot[bot]`) |
| **Status** | **Provisioned** 2026-08-05; **transferred to the enterprise** 2026-08-15 (Decision [2026-08-15-0002]) |
| **Purpose** | Enterprise promotion actor: open and auto-merge content-gated `develop → main` PRs so `on: pull_request` checks run |
| **Named owner** | `@WSwarm` (Balazs Nagy) |
| **App owner (GitHub)** | Enterprise account (internal visibility). Transfer attested 2026-08-15: `GET /apps/noemi-release-bot` now 404s for a non-enterprise token (expected); App ID is still `4490886` (bot avatar `/in/4490886`). Do not rotate `RELEASE_APP_ID` / `RELEASE_APP_PRIVATE_KEY`. |
| **Credential** | App private key — Actions secret `RELEASE_APP_PRIVATE_KEY` (org- or repo-level copy of the **same** enterprise key); App ID in `RELEASE_APP_ID` (`4490886`) |
| **Runtime token** | Installation token minted per run by `actions/create-github-app-token`, ~1 hour lifetime |
| **Permissions** | Contents **read and write**, Pull requests read/write, Metadata read. No Workflows, Administration, or Secrets |
| **Installed on** | Enterprise organizations `newpush`, `project-noemi`, `newpush-labs` — the same fleet as `noemi-reviewer[bot]`. **Not** a `project-noemi/agents`-only install |
| **Rotation** | None scheduled; revoke and re-key on suspected exposure. The installation token itself expires per run |
| **May author feature work?** | **No.** It opens the promotion PR (a merge of already-reviewed `develop` into `main`). It does not write `CHANGELOG.md` or push commits to `main` (`git.commit: false`) |
| **May approve PRs?** | **No.** Approval is a human-only act |
| **May merge PRs?** | **Yes — scoped exception only.** Auto-merge of `develop → main` promotion PRs opened by the release workflow in any installed fleet repo. No other PR, no other branch, no other workflow |

#### The sanctioned merge exception

`noemi-agent` and `noemi-reviewer` still **may not merge**. This App is the
only machine identity that may, and only because promotion is not a new review
surface: every commit on `develop` already passed human review, and
`require-develop-source.yml` guarantees the promotion PR's only possible source
is `develop`. Using the **same** enterprise App for the same promotion job in
another fleet repository is the design, not a widening. Widening would be:
other workflows, feature branches, or a protection bypass on `main`.

The exception is **workflow-scoped, not token-scoped.** Contents + Pull
requests write is enough to merge any PR the App can see; GitHub has no
permission that means "merge promotion PRs only." The bound is that only the
release workflow receives the minted token, and it only opens/merges the
`develop → main` promotion PR. Do not hand this token to another workflow.

Verified executions (author *and* merger `noemi-release-bot[bot]`): promotion
PRs #360, #363, #380, #387, #391, #396. Releases are stamped afterwards by
`github-actions[bot]` via `GITHUB_TOKEN` (tags and GitHub Releases, not branch
writes).

If `RELEASE_APP_ID` / `RELEASE_APP_PRIVATE_KEY` are unset, the promotion step
no-ops cleanly — it does not fall back to `GITHUB_TOKEN` or a human PAT.

Transfer does **not** install the App on the other fleet orgs by itself. After
the 2026-08-15 ownership move, confirm installs on `newpush` and
`newpush-labs` at
<https://github.com/apps/noemi-release-bot/installations/new> if they are not
already present. The `project-noemi` install is still live: the bot identity
continues to resolve and historical promotion PRs still attribute to
`noemi-release-bot[bot]`.

### Conductor identity — `noemi-conductor`

The issue-coding loop needs a third actor that can comment on issues without
being the producer or the reviewer (Decision [2026-08-16-0004]). Issue chatter
attributed to `noemi-agent` would make the later PR look self-planned. Issue
chatter attributed to `noemi-reviewer-bot[bot]` would mix planning with PR
review and destroy the cross-model trail.

| Field | Value |
|---|---|
| **Identity** | `noemi-conductor` (GitHub App; comments as `noemi-conductor[bot]`) |
| **Status** | **Provisioned.** App id `5066927`, slug `noemi-conductor`. Installed on all repositories of `newpush`, `project-noemi`, `newpush-labs` (Decision [2026-09-26-0001]) |
| **Purpose** | Comment on issues and apply `noemi:*` labels for triage, sufficiency, planning, and stops |
| **Named owner** | `@WSwarm` (Balazs Nagy) |
| **Credential** | Infisical `CONDUCTOR_APP_ID` + `CONDUCTOR_APP_PRIVATE_KEY`. The CLI mints a one-hour installation token at runtime (`scripts/github-app-token.js`). Optional override: `CONDUCTOR_GH_TOKEN` (already-minted installation token). Never a producer or human PAT |
| **Permissions** | Issues read/write, Metadata read. **No** Contents write. **No** Pull requests write. **No** Workflows, Administration, or Secrets |
| **May author code?** | **No** |
| **May open PRs?** | **No** |
| **May review or approve PRs?** | **No** |
| **May merge PRs?** | **No** |

Do not provision this identity by widening `noemi-agent` or
`noemi-reviewer-bot`. A new App with Issues-only scope is the point.

See `docs/architecture/issue-coding-loop.md` and
`agents/engineering/issue-conductor.md`.

#### Create the GitHub App (human, once)

**Adopters:** create your own `{your-company}-conductor` GitHub App and record it in your own register following this template.

Signed in as an **owner of the org** where you will create the App (or as an enterprise owner if you will transfer the App later):

1. Open **New GitHub App** at your org Settings → Developer settings → GitHub Apps → New GitHub App (for example, `https://github.com/organizations/<your-org>/settings/apps/new`).
2. **GitHub App name:** `{your-company}-conductor` (must be globally unique; add a suffix only if GitHub rejects the name).
3. **Homepage URL:** your repository or company site (for example, `https://github.com/<your-org>/<your-agents-repo>`).
4. **Webhook:** uncheck **Active**. This App does not receive events.
5. **Repository permissions** (nothing else):
   - **Issues:** Read and write
   - **Metadata:** Read-only (GitHub requires this)
6. **Account permissions:** none.
7. **Where can this GitHub App be installed?** **Any account** (if you operate across multiple orgs).
8. Create the App. Copy the **App ID**. Generate a **private key** and keep the `.pem` on disk only long enough to load it into your SecretOps vault.

In **your** terminal (never paste the PEM into chat):

```bash
infisical secrets set CONDUCTOR_APP_ID='<your-app-id>' --env=dev
infisical secrets set CONDUCTOR_APP_PRIVATE_KEY="$(cat /path/to/your-conductor.private-key.pem)" --env=dev
```

Or, if using 1Password, store the App ID and private key in a secure note or password item via the 1Password UI.

Then **install** the App on **every org** where the loop will operate, **all repositories** recommended:

1. Navigate to `https://github.com/apps/{your-company}-conductor`.
2. Click **Install** for each org.
3. Select **All repositories** (or **Only select repositories** if you prefer scoped access).

If GitHub refuses installation on additional orgs, check that the App's **Where can this GitHub App be installed?** setting is **Any account**, not **Only on this account**.

Permissions stay Issues read/write and Metadata read. The runtime mints `{your-company}-conductor[bot]` installation tokens for the repository owner. Do not store a long-lived PAT as `CONDUCTOR_GH_TOKEN` unless you are debugging the mint path.

**Fleet repositories (reusable workflow):** a repository that runs the loop through `templates/ci/coding-loop-caller.yml` has no vault access of its own, so the same two values are stored as GitHub Actions secrets named `CONDUCTOR_APP_ID` and `CONDUCTOR_APP_PRIVATE_KEY` — preferably organization secrets scoped to the repositories that run the loop. The caller passes them by name to `.github/workflows/coding-loop.yml`, which hands them to the runtime; the installation token is still minted per run for the calling repository's owner and never stored. `CONDUCTOR_GH_TOKEN` remains the already-minted override.

#### Finding the installation ID

**Adopters:** installation IDs are not stored in your register, vault, or workflow configuration.

**Installation IDs are not stored** in documentation, vault configuration, or code. They change on uninstall/reinstall and go stale silently, so recording them creates a maintenance hazard and a false sense of configuration truth.

Instead, installation IDs are **resolved at runtime** by the code that needs them:

1. The CLI (`scripts/github-app-token.js` → `mintGithubAppInstallationToken`) mints an App JWT, lists the App's installations with `GET /app/installations`, and picks the installation whose `account.login` matches the repository owner.
2. Humans can find installation IDs at `https://github.com/organizations/<org>/settings/installations` (org settings → Third-party Access → GitHub Apps). For a user account: `https://github.com/settings/installations`.
3. The API equivalent: `GET /orgs/{org}/installation` or `GET /repos/{owner}/{repo}/installation` (requires App JWT auth).

The loop runtime calls `mintGithubAppInstallationToken` with the `owner` argument derived from the repository being acted upon. When the App is installed on multiple orgs, the correct installation is selected automatically by matching the owner name. No installation IDs appear in the vault, environment variables, or workflow configuration.

#### Leverage an AI-as-a-Service provider (optional)

**Adopters:** you can run the entire stack yourselves—creating the conductor App, managing installs, rotating credentials, and operating the vault. This is the default and fully supported path.

Alternatively, you can hand this operational burden to an **AI-as-a-Service provider** to create, install, and manage the GitHub Apps, vault secrets, and loop infrastructure on your behalf. One example of such a provider is **NewPush** ([noemi.newpush.com](https://noemi.newpush.com) / [newpush.com](https://newpush.com)), which operates the reference fleet for this framework. Leveraging a provider is not required and is not the default—it is an optional operational model for teams that prefer managed infrastructure.

#### Classic PAT and SSO

`AGENT_GH_TOKEN_CLASSIC` is a **user** PAT. GitHub shows **Configure SSO →
Authorize** on that token **only when the organization enforces SAML SSO**.
If `newpush` does not, that control is absent and is not a defect. Access
then comes from org membership / team role (for example **Coders** with
Write). Verify with `permissions.push` on the target repo, not with the SSO
menu.

### Effective-permission posture — the token is the boundary

GitHub resolves a *user's* access as the **highest** of all grants. The two
machine **user** identities (`noemi-agent`, `noemi-reviewer`) are organization
members of the `developers` team, which holds `maintain` on this repository, so
both resolve to `maintain` regardless of the direct collaborator grants recorded
above (`push` for the producer, `pull` for the reviewer).

The GitHub **Apps** in this register (`noemi-reviewer[bot]`,
`noemi-release-bot[bot]`, `noemi-conductor[bot]`, `noemi-producer[bot]`) are
not users and do not inherit team membership. Their installation tokens carry
exactly the App permissions in this register.

**Decision (2026-08-03, repository owner): the bots remain in `developers` and
`coders`.** The team memberships are accepted as-is and the account-level
permission is not narrowed.

`maintain` cannot change branch protection, manage secrets, or add collaborators
(`admin: false`), so it cannot bypass the review gate. It can adjust repository
settings and delete branches.

#### What this decision means

Account-level permission is **not** a limiting factor for these identities.
Every constraint in this register is therefore enforced by **token scoping
alone** — it is the boundary, not a second layer behind one. The reviewer's
inability to author code is real (verified `403`) precisely and only because its
token lacks `Contents: write`.

Three rules follow, and they are load-bearing rather than advisory:

1. **Fine-grained tokens only. Never a classic PAT.** A classic token with
   `repo` scope on either account inherits the full `maintain` grant and
   silently voids every scoping decision in this document. Classic tokens have
   no per-permission granularity, so there is no safe way to issue one here.
2. **Re-probe capabilities after every rotation.** Rotation is when scoping
   drifts wider than intended. See the reviewer's verified-capabilities table
   for the probe set.
3. **Never widen a token to clear a failure.** A `403` from one of these
   identities is the control functioning. Diagnose what asked for the
   permission before granting it.

An organization or team change can still widen these identities without touching
this repository. Re-verify effective access after any such change:

```bash
for u in noemi-agent noemi-reviewer; do
  gh api "repos/project-noemi/agents/collaborators/$u/permission" --jq '"\(.user.login): \(.role_name)"'
done
```

A machine *user* consumes a paid seat on the Enterprise plan. This is the
accepted cost of having a bot identity that can be a PR author.

## Least-privilege token scoping

Create a **fine-grained** PAT (not classic), scoped to the single repository:

| Permission | Level | Why |
|---|---|---|
| Contents | Read and write | Push agent branches |
| Pull requests | Read and write | Open and update PRs |
| Metadata | Read | Mandatory for fine-grained tokens |
| Workflows | *Read and write — only if needed* | See caveat below |

**Workflows caveat.** Without `Workflows: write`, any push whose diff touches
`.github/workflows/**` is rejected outright. Granting it lets agents modify CI —
including the `require-develop-source` merge gate, which
`.github/CODEOWNERS` deliberately restricts to owner review precisely because
automation edited that gate during 2026-07 to unblock its own PRs
(Decision [2026-08-01-0002]).

Prefer to **leave `Workflows` unchecked**. Let workflow changes fail loudly and
be made by a human. Grant it only if you accept that CODEOWNERS review is the
sole remaining guard on CI definitions.

Do **not** grant: Administration (branch protection), Secrets, Actions
variables, or any organization-level permission.

## Provisioning runbook

Steps 1–3 require a human. They cannot be delegated to an agent, because an
agent creating its own credential defeats the separation this document exists to
establish.

### 1. Create the machine account

Register `noemi-agent` on GitHub with a mailbox the owner controls (a distribution
or alias address, not a personal inbox) and enable 2FA. Set the profile name to
something unmistakably non-human, e.g. `NoéMI Agent (bot)`.

### 2. Mint the fine-grained token

Signed in **as `noemi-agent`**: Settings → Developer settings → Personal access
tokens → Fine-grained tokens → Generate new token.

- Resource owner: `project-noemi`
- Repository access: **Only select repositories** → `project-noemi/agents`
- Permissions: exactly the table above
- Expiration: 90 days

### 3. Store the token in Infisical

Never paste the token into a chat session, a file, or a commit
(`CLAUDE.md` → Mandatory Security Rules).

```bash
infisical secrets set AGENT_GH_TOKEN="<paste-in-your-terminal>" --env=dev
```

Verify it resolves without printing it:

```bash
bash scripts/agent-gh.sh whoami     # expect: noemi-agent (User)
```

`.infisical.json` is gitignored (org-specific — each clone runs `infisical
init`), so a fresh clone or a CI job has no project link and secret lookup fails.
Set the project ID explicitly where running `init` is not practical:

```bash
export INFISICAL_PROJECT_ID=<your-workspace-id>
```

A project ID is not a secret. In GitHub Actions it belongs in **Variables**, not
Secrets — putting non-secrets in Secrets makes it harder to see what genuinely
needs protecting.

### 4. Grant repository access

Run as a repo admin:

```bash
gh api --method PUT repos/project-noemi/agents/collaborators/noemi-agent \
  -f permission=push
```

`push` is `write` — enough to open PRs, insufficient to change protection.

### 5. Pin the expected identity

Add to your shell profile or the project env so the wrapper refuses to act if
the token ever resolves to a human account:

```bash
export AGENT_GH_EXPECTED_LOGIN=noemi-agent
```

## Usage

```bash
# Open an agent PR under the machine identity
bash scripts/agent-gh.sh pr create --base develop \
  --title "fix(scope): subject" --body "..."

# Verify which identity a token resolves to
bash scripts/agent-gh.sh whoami

# Cross-org (live-fire, `{company}-agents`): classic PAT, same GitHub user.
# Does not fall back to AGENT_GH_TOKEN if classic is missing.
AGENT_GH_USE_CLASSIC=1 bash scripts/agent-gh.sh whoami
AGENT_GH_USE_CLASSIC=1 bash scripts/agent-gh.sh api repos/newpush/newpush-agents --jq .full_name
```

`AGENT_GH_TOKEN` stays the default fine-grained producer credential. `AGENT_GH_TOKEN_CLASSIC` is a second Infisical secret, minted as **`noemi-agent`** (never a human account). Set `AGENT_GH_USE_CLASSIC=1` per command; do not put that flag in the vault. Decision [2026-09-24-0002].

Agents push branches and open PRs through this wrapper. Humans then review and
merge with their own credentials — the separation is the point.

Remote sandboxes without `gh` use `node scripts/agent-pr.js` instead (same
token, same identity guard). See the scheduled-session contract below.

## Git transport over SSH

On operator workstations, agents push Git over SSH. Each workstation holds one
key per identity, and `~/.ssh/config` gives each identity its own host alias:

| Identity | Private key | SSH host | Remote form |
|---|---|---|---|
| Human operator | `~/.ssh/id_ed25519_github_<human>` | `github.com` | `git@github.com:ORG/REPO.git` |
| `noemi-agent` | `~/.ssh/id_ed25519_github_noemi-agent` | `github-noemi-agent` | `git@github-noemi-agent:ORG/REPO.git` |

```sshconfig
Host github-noemi-agent
  HostName github.com
  User git
  IdentityFile ~/.ssh/id_ed25519_github_noemi-agent
  IdentitiesOnly yes
```

- **`origin` is the human.** In a workstation clone, `origin` authenticates as
  the operator. Push agent branches to the agent alias explicitly:
  `git push git@github-noemi-agent:ORG/REPO.git HEAD:refs/heads/<branch>`.
  Push identity is recorded at push time and cannot be corrected afterwards.
- **SSH carries Git only.** Open the pull request with the token through
  `scripts/agent-gh.sh`, as in [Usage](#usage). The token decides PR authorship.
- **`IdentitiesOnly yes` is required.** Without it, ssh can offer a key that
  belongs to the other identity first. GitHub then accepts it, and the push is
  attributed to the wrong account without any error.
- **Verify before pushing.** `ssh -T git@github-noemi-agent` must answer
  `Hi noemi-agent!`. On `Permission denied (publickey)`, stop and surface the
  gap. Never fall back to `origin`.
- **An SSH key has no scopes.** It can push to every repository `noemi-agent`
  can write to, including `.github/workflows/*`, which the fine-grained token
  refuses. So for SSH pushes the boundary is the account's effective
  permission (see [Effective-permission posture](#effective-permission-posture--the-token-is-the-boundary)),
  not a token scope.
- **One key per workstation.** Keys are never copied between machines, so a
  lost or retired workstation means revoking exactly one key.
- **Agents never read, print, copy or upload the private key files.**

### Adding a workstation

1. On the workstation, as the operator:
   `ssh-keygen -t ed25519 -N "" -C "noemi-agent@<host> github" -f ~/.ssh/id_ed25519_github_noemi-agent`.
   The key has no passphrase so unattended agents can use it. File permissions
   (`600`) and disk encryption protect it.
2. Add the `Host github-noemi-agent` block above to `~/.ssh/config`.
3. A human signed in as `noemi-agent` adds the public key under Settings → SSH
   and GPG keys (type *Authentication*), titled with the host name. The producer
   tokens deliberately lack `admin:public_key`: as in the
   [Provisioning runbook](#provisioning-runbook), an agent must not register its
   own credentials.
4. Verify with `ssh -T git@github-noemi-agent`.

## Scheduled-session environment contract

The scheduled Doc routine — and any other remote sandbox that has Node and
outbound HTTPS but **no** `gh`, `infisical`, or `op` — cannot wrap commands in
a vault CLI. `scripts/agent-pr.js` is the authoring path there. It reads
`AGENT_GH_TOKEN` from process memory only (Fetch-on-Demand).

The **environment owner** (a human; not an agent, not a commit in this
repository) must inject these two names into that sandbox's secret settings:

| Variable | Required value |
|---|---|
| `AGENT_GH_TOKEN` | the `noemi-agent` fine-grained PAT (same secret already stored in Infisical) |
| `AGENT_GH_EXPECTED_LOGIN` | `noemi-agent` |

Do **not** paste the token into a chat session, write it to disk, commit it, or
run `gh secret set` from an agent session — any of those copies the secret out
of the vault. Copy it from Infisical into the sandbox vendor's secret UI in a
local terminal the owner controls.

This repository **cannot** complete that injection. Interactive sessions that
already resolve the token (verified here with `bash scripts/agent-gh.sh whoami`
→ `noemi-agent`) are not evidence the scheduled sandbox has it. The 2026-08-05
scheduled run authored PR #361 as `noemi-agent`; every scheduled run since
2026-08-07 has not — the defect is isolated to that environment's secret
settings (Clarification [2026-08-09]).

Verification the next scheduled run must perform before opening a PR:

```bash
node scripts/agent-pr.js whoami        # expect: noemi-agent
```

If that refuses, the mandated behavior is still **stop and surface the gap**.
There is no recorded §7 exemption for owner-authored scheduled doc PRs.

## Re-tightening after rollout

`main` is configured with `enforce_admins: true` and empty PR bypass allowances
via `scripts/setup-branch-protection.sh`: no direct pushes and no admin/bot
bypass of the promotion PR path. That is intentional — promotion is only through
a `develop` → `main` PR with required `check-source-branch` (and validate)
checks. Approvals on main default to zero (`MAIN_REQUIRE_APPROVALS=0`) because
review already happened on `develop`.

`develop` still runs with `enforce_admins: false` so humans can land exceptional
integration fixes if needed; day-to-day agent work still goes through bot-authored
PRs into `develop` with a human approval.

To re-apply the full policy (including enabling repository auto-merge):

```bash
bash scripts/setup-branch-protection.sh
# optional one-approval gate on the release PR only:
MAIN_REQUIRE_APPROVALS=1 bash scripts/setup-branch-protection.sh
```

Do **not** turn `enforce_admins: true` on `develop` until agent PRs are reliably
bot-authored. With that flag and no bot identity, every agent PR into `develop`
becomes unmergeable and admins have no escape hatch.

## Rotation and revocation

- **Rotate** every 90 days: mint a new token as `noemi-agent`, update the
  Infisical secret, confirm with `agent-gh.sh whoami`, then delete the old token.
  Re-inject the new value into the scheduled-session secret settings in the
  same rotation (the sandbox does not read Infisical).
- **Revoke immediately** if a token appears in logs, a commit, a chat
  transcript, or CI output. Revoking is safe — it only stops agents from opening
  PRs; it cannot affect merged history.
- **Revoke an SSH key** when its workstation is retired, lost or reimaged:
  signed in as `noemi-agent`, delete it under Settings → SSH and GPG keys.
  `https://github.com/noemi-agent.keys` lists the registered public keys.
- **Audit** what the producer did: `gh search prs --author=noemi-agent --repo project-noemi/agents`
- **Audit** what the release App did: `gh search prs --author=app/noemi-release-bot --repo project-noemi/agents`
- **Re-key the release App** on suspected exposure of `RELEASE_APP_PRIVATE_KEY`:
  generate a new private key on the App, replace the Actions secret, delete the
  old key. There is no 90-day rotation for the App key.

## Audit Log

```json
{
  "task": "Register machine identities for agent-authored pull requests and promotion",
  "inputs": [
    "repo: project-noemi/agents",
    "identities: noemi-agent, noemi-reviewer, noemi-release-bot"
  ],
  "actions": [
    "created fine-grained PAT scoped to single repo",
    "stored producer credential in Infisical as AGENT_GH_TOKEN",
    "granted write (push) permission on repository",
    "registered noemi-release-bot as an enterprise-level GitHub App with scoped develop-to-main merge exception",
    "documented scheduled-session AGENT_GH_TOKEN injection contract"
  ],
  "risks": [
    "machine user consumes a paid Enterprise seat",
    "Workflows:write would let agents edit the merge gate — left ungranted",
    "release App merge right is a sanctioned exception; widening it would collapse human-only merge",
    "scheduled Doc sandbox still lacks AGENT_GH_TOKEN until the environment owner injects it"
  ],
  "result": "Producer, reviewer, and release identities registered; approval gate enforceable; promotion merge exception scoped"
}
```
