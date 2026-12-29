# Upstream Sync Guide

## Overview

\[MyOrganization]/agents is derived from [project-noemi/agents](https://github.com/project-noemi/agents), the source-available (BUSL-1.1, 6-month conversion to Apache-2.0) Project NoéMI agent library. This guide describes the process for keeping the your private "fork" in sync with upstream improvements of Project NoéMI while preserving Organization-specific intellectual property.

A repository that only reads the library, without running its own copy, does not need a fork: see [Consuming the Library as a Reference](CONSUMING_AS_REFERENCE.md).

**Source of truth:**

| Remote     | Repository                                      | Purpose                        |
|------------|-------------------------------------------------|--------------------------------|
| `origin`   | `github.com/MyOrganization/agents`              | MyOrganization's private fork  |
| `upstream` | `github.com/project-noemi/agents`               | NoéMI Fair Source original     |

**Working branch:** `develop`

---

## Conflict Policy

- **Always resolve conflicts in favour of my Organization's own changes** where they diverge from upstream. The script does this automatically with `-X ours`.
- Never force-push upstream changes over local work.
- Both `upstream/develop` and `upstream/main` should be merged (they may contain different commits).
- **Overrides are surfaced, not silent.** Any file where an upstream edit collided with a local customization (and our version was kept) is listed in the PR body so a reviewer can confirm we didn't drop an upstream fix we actually wanted.
- **Organization rules live in configuration layers, not in `AGENTS.md`.** `org/<org>/AGENTS.md` layers listed in `AGENTS.layers` are never shipped upstream, so syncs do not touch them. After a sync, re-run `npm run generate` so `CLAUDE.md`/`GEMINI.md` import the current layer stack. See [configuration-layers.md](configuration-layers.md).

---

## PR-Based Sync (Reviewed)

The reference script `scripts/sync-upstream.sh` is **PR-based**: it never pushes
to `develop` or `main` directly. Instead it opens a **reviewed pull request** so
a human approves every upstream change before it lands. This is the recommended
and default path.

```bash
cd /path/to/MyOrganization/agents
git checkout develop          # start clean, on develop

./scripts/sync-upstream.sh --dry-run   # report drift only; change nothing
./scripts/sync-upstream.sh             # detect drift, merge, open a PR
```

What the script does:

1. Checks `git` and `gh` are present (fails clearly if `gh` is missing).
2. Ensures the `upstream` remote exists; fetches `origin` and `upstream`.
3. **Duplicate guard:** if a `sync/upstream-*` PR is already open, it prints that
   PR's URL and exits — it will not open a second one.
4. Reports drift from `upstream/main` and `upstream/develop`. With `--dry-run`,
   stops here. If there's no drift, reports "Already up to date" and exits 0.
5. Creates a collision-safe `sync/upstream-YYYY-MM-DD` branch from `origin/develop`.
6. Merges `upstream/main` then `upstream/develop`, auto-resolving conflicting
   hunks with `-X ours` and recording every overridden file.
7. Pushes the sync branch and opens a PR whose body lists overridden files,
   changed files, included upstream commits, and a reviewer checklist.

### Resuming after a structural conflict (`--continue`)

`-X ours` resolves *content* conflicts automatically. **Structural** conflicts —
upstream renamed a file we modified, or modified a file we deleted — cannot be
auto-resolved and stop the run with exit code 1. Resolve them by hand, then
resume the same sync branch (do **not** re-run bare, which would start a new
branch):

```bash
git status                    # see the unmerged paths
# edit conflicts — keep our logic; for modify/delete decide if the file stays
git add -A && git commit -m "Resolve structural conflicts"
./scripts/sync-upstream.sh --continue
```

### Letting an agent drive it

For a scheduled (e.g. daily) run, hand the whole flow to a coding agent using the
drop-in prompt in [SYNC_AGENT_PROMPT.md](SYNC_AGENT_PROMPT.md). It encodes the
preflight → dry-run → execute → evaluate-exit-code → resolve loop, including the
duplicate and structural-conflict cases.

### Testing the sync logic offline

Before relying on a change to the script, run the offline harness. It builds a
synthetic upstream + fork, stubs `gh`, and verifies override surfacing,
`--continue`, dry-run, and the duplicate guard — **no network or real `gh`/auth
required**:

```bash
./scripts/test-sync-upstream.sh        # expects: ALL PASS
```

### Forking to another organization

Org-specific values are environment-driven (Decision `[2026-06-19-0002]`), so a
clean fork runs unmodified. Override defaults without patching the script:

```bash
NOEMI_UPSTREAM_URL=https://github.com/project-noemi/agents.git \
NOEMI_LOCAL_BRANCH=develop \
./scripts/sync-upstream.sh
```

| Variable                | Default                                      | Purpose                  |
|-------------------------|----------------------------------------------|--------------------------|
| `NOEMI_UPSTREAM_REMOTE` | `upstream`                                   | Name of the upstream git remote |
| `NOEMI_UPSTREAM_URL`    | `https://github.com/project-noemi/agents.git`| Upstream repository URL  |
| `NOEMI_LOCAL_BRANCH`    | `develop`                                    | PR base branch in your fork |

---

## GitHub Packages on a private clone

This repository's Gmail executive-assistant workflow publishes a container to GHCR (`ghcr.io/<owner>/gmail-executive-assistant`). On `project-noemi` that image is a **public** reference artifact. On your private `{org}/{org}-agents` copy the same workflow still runs, and the package it creates is **your** org's.

GitHub's default is a **private** package. Private packages stay private until an org admin both:

1. enables **Public** under the org's **Settings → Packages → Package creation**, and
2. opens that package's **Package settings → Danger Zone → Change visibility → Public** and types the package name.

Step 2 cannot be undone. REST and GraphQL cannot change Container registry visibility; the UI is the only switch. The workflow never flips visibility.

For private agentic work:

- Leave org **Package creation → Public** unchecked. Members can still create **private** packages.
- Treat an anonymous `docker manifest inspect ghcr.io/<your-org>/gmail-executive-assistant:latest` that **succeeds** as a leak: anyone can pull the image.
- The publish workflow **fails** on a non-`project-noemi` owner when that anonymous inspect succeeds, so a sync from upstream cannot quietly make your image world-pullable.
- On `project-noemi` only, the same anonymous inspect is required to succeed (Decision [2026-10-05-0003]).

If you need a public image in your own org, turn Public creation on, change that one package in the UI, and accept that GitHub will not let it go private again. Leave every other package private.

Decision [2026-10-05-0005]. README pointer: [GitHub Packages on a private clone](../README.md#github-packages-on-a-private-clone).

---

## Weekly (or Daily) Sync Process

This can be performed on any cadence by the repository admin. Budget 5–10 minutes.

### Option 1: Automated Script (Recommended)

See [PR-Based Sync (Reviewed)](#pr-based-sync-reviewed) above — run
`./scripts/sync-upstream.sh --dry-run` then `./scripts/sync-upstream.sh`. The
script opens a reviewed PR; a human merges it.

### Option 2: Manual Git Commands

> **Note:** Options 2–4 below are **direct-merge fallbacks** that push to
> `develop` without a review PR. Prefer Option 1 (the script) so every upstream
> change lands through a reviewed pull request. Use these only for manual
> recovery or in environments without `gh`.

```bash
cd /path/to/MyOrganization/agents
git checkout develop

# 1. Fetch upstream
git fetch upstream

# 2. Review new commits
git log develop..upstream/develop --oneline
git log develop..upstream/main --oneline

# 3. Merge (develop first, then main)
git merge upstream/develop --no-edit
git merge upstream/main --no-edit

# 4. If conflicts occur:
#    - Open conflicting files
#    - Keep my organization's version where they diverge
#    - git add <resolved-files>
#    - git commit

# 5. Push
git push origin develop
```

### Option 3: Using Claude Code (CLI)

If the admin has Claude Code installed, simply open a terminal in the repository and say:

```
sync upstream
```

Claude will recognise the workflow from project memory and execute the full sync process interactively.

### Option 4: Using Google Antigravity

[Google Antigravity](https://antigravity.google/) is Google's agentic IDE with built-in AI agents and terminal access. If the admin uses Antigravity as their primary development environment, the sync can be performed entirely within it.

#### Setup (First Time Only)

1. Open the cloned `MyOrganization/agents` repository as a workspace in Antigravity.
2. Create a **Workflow** (saved prompt) for reuse. In Antigravity, workflows are saved prompts you trigger with `/`. Create one called `sync-upstream`:

   **Workflow name:** `sync-upstream`
   **Prompt:**
   ```
   Sync this repository with the upstream Fair Source repository (project-noemi/agents).

   Steps:
   1. Run: git remote add upstream https://github.com/project-noemi/agents.git 2>/dev/null || true
   2. Run: git fetch upstream
   3. Show drift: git log develop..upstream/develop --oneline && git log develop..upstream/main --oneline
   4. If there are new commits, ask me whether to merge.
   5. If I confirm, run: git merge upstream/develop --no-edit && git merge upstream/main --no-edit
   6. If conflicts occur, stop and list the conflicting files. Our policy: keep my organization's version.
   7. If merge succeeded, run: git push origin develop

   Always show me what changed before merging. Never force-push.
   ```

3. Optionally, add a **Rule** to Antigravity that applies to this workspace:

   **Rule:**
   ```
   This repository (MyOrganization/agents) tracks project-noemi/agents as its
   upstream source. When resolving merge conflicts between upstream and local changes,
   always preserve my organization's version. The upstream remote URL is:
   https://github.com/project-noemi/agents.git
   ```

#### Weekly Sync with Antigravity

Once the workflow is saved, run the sync any Monday by typing:

```
/sync-upstream
```

The Antigravity agent will execute the steps, show you the drift, ask for confirmation, and handle the merge — all within the IDE.

#### Alternative: Direct Terminal Prompt

If you prefer not to create a workflow, open the Antigravity agent panel and paste:

```
Run ./scripts/sync-upstream.sh --dry-run to check for upstream drift, then show me the results.
If there are changes available, ask me whether to proceed with the full sync via ./scripts/sync-upstream.sh
```

The agent has full terminal access and will execute the script directly.

---

## Using Antigravity CLI (`agy`) for Upstream Sync

For admins on Google Workspace using [Antigravity CLI (`agy`)](https://antigravity.google/docs/getting-started) (Google's successor to Gemini CLI), the sync can also be performed through Antigravity. The underlying git commands are identical.

### Setup (First Time Only)

1. Install Antigravity CLI (`agy`):
   ```bash
   # macOS / Linux / ChromeOS Linux
   curl -fsSL https://antigravity.google/cli/install.sh | bash
   ```
   (On Windows PowerShell: `irm https://antigravity.google/cli/install.ps1 | iex`.)

2. Navigate to the repository:
   ```bash
   cd /path/to/MyOrganization/agents
   ```

3. Ensure Antigravity can read the project context by checking that `AGENTS.md` and `GEMINI.md` exist in the repository root (`GEMINI.md` is generated by `scripts/generate_gemini.js`).

### Weekly Sync with Antigravity CLI

Open Antigravity CLI (`agy`) in the repository directory and use this prompt:

```
I need to sync this repository with its upstream source. This repo
(MyOrganization/agents) tracks project-noemi/agents as upstream.

Please perform the following steps:
1. Ensure the upstream remote is set: git remote add upstream https://github.com/project-noemi/agents.git (ignore error if it already exists)
2. Fetch upstream: git fetch upstream
3. Show me new commits: git log develop..upstream/develop --oneline && git log develop..upstream/main --oneline
4. If there are new commits, merge them: git merge upstream/develop --no-edit && git merge upstream/main --no-edit
5. If there are conflicts, stop and show me which files conflict. Our policy is to keep my organization's version.
6. Push the result: git push origin develop
```

Alternatively, use the sync script directly:

```
Run ./scripts/sync-upstream.sh --dry-run first to check for drift,
then run ./scripts/sync-upstream.sh to merge and push.
```

## Using Grok Build for Upstream Sync

If the admin uses **Grok Build** (`grok`), the same git steps apply. Grok reads this repository's `AGENTS.md` and `CLAUDE.md`; there is no generated `GROK.md`. Install the CLI from [`tool-usages/grok-build-local-workspace.md`](tool-usages/grok-build-local-workspace.md) if it is not on `PATH`.

### Interactive

From the repository root:

```
grok
```

Then:

```
Read docs/UPSTREAM_SYNC.md and run ./scripts/sync-upstream.sh --dry-run. Show me the drift. Do not merge or push until I confirm.
```

### Headless dry-run

```bash
grok -p "Read docs/UPSTREAM_SYNC.md and run ./scripts/sync-upstream.sh --dry-run. Summarize the drift. Do not merge or push."
```

Never force-push. Treat Grok Build as a local orchestrator under the same approval rules as Claude Code and Antigravity CLI (`agy`).

### Automating with Google Apps Script (Optional)

For fully automated weekly checks within Google Workspace, you can create a Google Apps Script trigger that sends a Monday morning reminder to the admin:

```javascript
// Google Apps Script — Weekly upstream sync reminder
// Deploy: Extensions > Apps Script in any Google Sheet or standalone

function sendSyncReminder() {
  var admin = 'admin@MyOrganization.com'; // change to admin's email
  var subject = '[Agents Repo] Weekly upstream sync due';
  var body = [
    'It\'s time for the weekly upstream sync of MyOrganization/agents.',
    '',
    'Steps:',
    '1. Open a terminal in the agents repository',
    '2. Run: ./scripts/sync-upstream.sh --dry-run',
    '3. Review the drift report',
    '4. If it looks good, run: ./scripts/sync-upstream.sh',
    '',
    'Upstream: https://github.com/project-noemi/agents',
    'Our repo: https://github.com/MyOrganization/agents',
    '',
    'If using Antigravity CLI (agy) or Grok Build, paste the matching sync prompt from docs/UPSTREAM_SYNC.md.'
  ].join('\n');

  MailApp.sendEmail(admin, subject, body);
}

// Set up a weekly trigger (run this function once to install):
function installWeeklyTrigger() {
  ScriptApp.newTrigger('sendSyncReminder')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(9)
    .create();
}
```

### Automating with GitHub Actions (Optional)

For a fully automated drift check that runs in CI:

```yaml
# .github/workflows/upstream-sync-check.yml
name: Weekly Upstream Sync Check

on:
  schedule:
    - cron: '0 7 * * 1'  # Every Monday at 7:00 UTC (9:00 AM Budapest)
  workflow_dispatch:       # Allow manual trigger

jobs:
  check-drift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: develop
          fetch-depth: 0

      - name: Add upstream remote
        run: git remote add upstream https://github.com/project-noemi/agents.git

      - name: Fetch upstream
        run: git fetch upstream

      - name: Check drift
        id: drift
        run: |
          DEVELOP_DRIFT=$(git log --oneline develop..upstream/develop 2>/dev/null || true)
          MAIN_DRIFT=$(git log --oneline develop..upstream/main 2>/dev/null || true)

          if [ -z "$DEVELOP_DRIFT" ] && [ -z "$MAIN_DRIFT" ]; then
            echo "status=up-to-date" >> $GITHUB_OUTPUT
            echo "✅ No upstream drift detected."
          else
            echo "status=drift-detected" >> $GITHUB_OUTPUT
            echo "⚠️ Upstream drift detected!"
            echo ""
            echo "New in upstream/develop:"
            echo "$DEVELOP_DRIFT"
            echo ""
            echo "New in upstream/main:"
            echo "$MAIN_DRIFT"
            echo ""
            echo "Files changed:"
            git diff --stat develop..upstream/develop 2>/dev/null || true
          fi

      - name: Create issue if drift detected
        if: steps.drift.outputs.status == 'drift-detected'
        uses: actions/github-script@v7
        with:
          script: |
            await github.rest.issues.create({
              owner: context.repo.owner,
              repo: context.repo.repo,
              title: `[Upstream Sync] New changes available from project-noemi/agents`,
              body: `The weekly drift check found new commits in the upstream repository.\n\nPlease run \`./scripts/sync-upstream.sh\` to merge them.\n\nSee [docs/UPSTREAM_SYNC.md](docs/UPSTREAM_SYNC.md) for the full process.`,
              labels: ['upstream-sync']
            });
```

---

## First-Time Setup

If cloning the repository fresh, the `upstream` remote won't exist yet. Set it up:

```bash
git clone git@github.com:MyOrganization/agents.git
cd agents
git remote add upstream https://github.com/project-noemi/agents.git
git fetch upstream
```

The sync script (`scripts/sync-upstream.sh`) will also add the remote automatically if it's missing.

---

## Troubleshooting

### "GitHub CLI (gh) not found"
The script requires `gh` on `PATH`, authenticated (`gh auth status`). Install it
from <https://cli.github.com/> and authenticate before running.

### `403` on push or `gh pr create`
The repo exists and `gh` is authenticated, but the push/PR is rejected. Under
Claude Code, pushing to the `project-noemi` org requires the **Claude GitHub
App** to be installed on the org — a personal access token is not sufficient.
Ask an org admin to install/grant the App, then retry.

### "Repository not found" when fetching upstream
The upstream URL is `https://github.com/project-noemi/agents.git` (public, no auth needed). Make sure you're not behind a corporate proxy that blocks GitHub.

### Merge conflicts (content)
The script auto-resolves content conflicts with `-X ours` and lists every
overridden file in the PR body — no manual action needed during the run, but
**review that list**. If you're merging manually (Options 2–4): keep my
organization's version. Open the conflicting file, look for `<<<<<<<` markers,
keep the code under `HEAD`, remove the upstream version, then:
```bash
git add <file>
git commit
```

### "Structural conflict on ..." (script exits 1)
A rename or modify/delete that `-X ours` cannot take. Resolve it by hand on the
current `sync/upstream-*` branch, commit, then resume with
`./scripts/sync-upstream.sh --continue` — **do not** re-run the script bare, as
that starts a fresh sync branch. See
[Resuming after a structural conflict](#resuming-after-a-structural-conflict---continue).

### "An open sync PR already exists" (script exits 1)
A `sync/upstream-*` PR is still open. The script won't open a second one — review
and merge (or close) the existing PR whose URL it printed, then run again.

### "Not on develop branch"
The script requires you to be on `develop`. Switch first:
```bash
git checkout develop
```

---

## Sync History

| Date       | Upstream Commits | Notes                          |
|------------|------------------|--------------------------------|
| 2026-03-31 | `f8c34ab` (develop), `90fc85f` (main) | Initial full sync, no conflicts |
