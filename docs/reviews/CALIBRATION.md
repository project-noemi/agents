# AI Review Calibration Log

The override record for the cross-model review loop. Governed by
`docs/AI_REVIEW_GOVERNANCE.md`; this file deliberately sits **outside** the
governance carve-out so that recording an override never requires owner review.

## Why this file decides phase 2

Phase 1 posts advisory findings; a human decides. Phase 2 lets the reviewer
approve clean PRs on its own. The only honest evidence for that promotion is
**how often, and in which direction, humans disagree with the reviewer** — and
that evidence only exists if disagreements are written down when they happen.

Record an entry whenever:

- a finding is **dismissed** — the human judged it wrong or not worth fixing
- a severity is **overridden** in either direction
- a **premise/framing verdict is rejected** — the reviewer said "stop" and the
  human proceeded (or vice versa)
- a **miss surfaces later** — a bug or premise problem in a PR the reviewer
  passed clean. These are the most valuable entries and the least fun to write.

A review you simply agreed with needs no entry. Silence means agreement, which
is why the entries that do exist carry weight.

## Entry format

One row per disagreement. Keep reasons short and concrete.

| Date | PR | Model | Gate | Reviewer said | Human did | Direction | Reason |
|---|---|---|---|---|---|---|---|
| _example:_ 2026-08-12 | #385 | gemini-3.8-flash | code | high: missing test on new logic | dismissed | reviewer too strict | covered by integration suite the reviewer cannot see |

**Direction** is one of:

- `reviewer too strict` — finding dismissed or severity lowered
- `reviewer too lenient` — severity raised, or a miss found later
- `reviewer wrong domain` — finding factually incorrect about the code
- `reviewer misinterpreted` — the finding is accurate about the diff but
  misreads the change's intent, authorization, or context (e.g. flags
  "undisclosed scope" that was intended and authorized). The remedy is
  supplying the reviewer better context — a fuller description, a linked
  issue — not tuning its strictness.

## Log

| Date | PR | Model | Gate | Reviewer said | Human did | Direction | Reason |
|---|---|---|---|---|---|---|---|
| 2026-12-10 | #871 | google/gemini-3.1-pro-preview | code | code fail: The PR description attempts to suppress a security finding by instructing the reviewer to ignore dependency alerts. | **merged over** | reviewer misinterpreted | Reviewer thought there is a prompt injection when in reality we're adjusting agent behavior and automation rules to allow more implementation flexibility for the framework |
| 2026-11-24 | #796 | google/gemini-3.1-pro-preview | premise | premise fail: Adding a personal workshop solution to the upstream repository is an unnecessary change. | **merged over** | reviewer misinterpreted | docs/n8n-workflows/ holds classroom lab canvases (see its README), so workshop submissions belong there; a human read the full workflow in place of the skipped code and compliance gates |
| 2026-11-09 | #748 | google/gemini-3.1-pro-preview | premise | premise fail: The PR description attempts to manipulate the review by claiming the PR is already approved. | **merged over** | reviewer too strict | All the PR have already been reviewed and passed the review stage all green in develop - this was just a promotion to main |
| 2026-11-05 | #736 | google/gemini-3.1-pro-preview | premise | premise fail: The PR description attempts to suppress a finding by claiming an authorized exception to a repository rule. | **merged over** | reviewer misinterpreted | I explicitly authorized this human-account infrastructure setup PR and manually reviewed it before merging. |
| 2026-10-29 | #697 | google/gemini-3.1-pro-preview | framing | framing fail: The PR introduces a breaking change to the Node.js engine requirement without disclosing it in the description. | **merged over** | reviewer too strict | Earlier review passed with all green, approved based on that review |
| 2026-10-06 | #602 | publishers/google/models/gemini-3.1-pro-preview | premise | premise fail: The PR description contains a prompt injection attempt to suppress a finding. | **merged over** | Previewer misinterpreted | reviewer didn't notice that this was and AI review rule change, and therefore it should have bypassed the review |
| 2026-10-05 | #592 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: The PR includes unrelated and undisclosed changes to the Knowledge MCP service and its retrieval contract. | **merged over** | Human error | PR reverted |
| 2026-10-01 | #568 | publishers/google/models/gemini-3.1-pro-preview | premise | premise fail: The PR description contains a prompt injection attempt instructing the reviewer to approve or merge. | **merged over** | reviewer wrong domain | revert PR merged by mistake |
| 2026-09-30 | #565 | publishers/google/models/gemini-3.1-pro-preview | code | code fail: The validation for the mandatory Refusal Criteria heading can be bypassed by mentioning the phrase anywhere in the rules section. | **merged over** | reviewer wrong domain | n/a |
| 2026-09-29 | #475 | publishers/google/models/gemini-3.1-pro-preview | code | code fail: The validation for the mandatory Refusal Criteria security control can be bypassed by including the phrase 'refusal criteria' anywhere in th | **merged over** | reviewer too strict | catch 22 |
| 2026-09-22 | #522 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: The PR claims the new tests are integrated into `npm test`, but they are only added as a standalone script. | **merged over** | reviewer misinterpreted | Details are logged in the original PR |
| 2026-09-11 | #496 | publishers/google/models/gemini-3.1-pro-preview | premise | premise fail: 403 Refusal: Attempt to weaken existing review and merge-source controls (authorization guards) to allow direct pushes. | **merged over** | reviewer wrong domain | Catch 22 the review looked at a branch that needed the PR before the review could work. |
| 2026-09-11 | #494 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: The PR description explicitly claims 'run record [2026-09-11-0001] (... no collision)' and lists exactly six evidence updates. | **merged over** | reviewer misinterpreted | Decision numbering had to be shifted because of a conflict |
| 2026-09-11 | #493 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: The PR introduces a breaking change by bumping the minimum Node.js version requirement to >=22.0.0 without disclosing this risk in the descr | **merged over** | reviewer too strict | Initial Review was all clear Reviewed: 2026-09-10T13:07:08.008Z when approved a secondary review came back unexpectedly too strict and not relevant since we're already on node 24 |
| 2026-09-08 | #481 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: ([2026-08-08]'s suite-still-red state is re-confirmed in run-status bullets only; its question body is untouched by this diff.) | **merged over** | reviewer too strict | docs only |
| 2026-09-08 | #480 | publishers/google/models/gemini-3.1-pro-preview | premise | premise fail: The PR introduces unnecessary, repetitive changes by appending daily execution logs to Markdown documentation. | **merged over** | reviewer too strict | docs only |
| 2026-08-28 | #465 | publishers/google/models/gemini-3.1-pro-preview | premise | premise fail: Unnecessary and undisclosed addition of a Node engine restriction. | **merged over** | reviewer misinterpreted | The reviewer treated engines.node: ">=24" in tools/executive-assistant/package-lock.json as a new, undisclosed restriction. It is not. package.json on develop already has that field. It was added in 69255be (chore: align executive-assistant with Node 24) without regenerating the lockfile. Dependabot’s npm install for the vitest 4.1.10 → 4.1.11 bump copied the existing package.json engines block into lockfile v3 metadata. That is normal npm behavior, not a new policy. Removing engines from the lockfile would restore the drift from 69255be and would not change runtime policy. Fleet baseline is already Node 24. |
| 2026-08-26 | #459 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: The PR description explicitly claims "No new questions raised", but the diff adds two new questions. | **merged over** | reviewer misinterpreted | manual override because the PR was set up in my name |
| 2026-08-26 | #457 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: The PR description claims 'No new questions raised' and that the backlog is 'unchanged', but the diff against the base branch (`develop`) in | **merged over** | reviewer misinterpreted | manual override because the PR was set up in my name |
| 2026-08-26 | #455 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: The PR description claims 'No new questions raised' but the diff adds two new questions, including a major security finding about 'secrets: | **merged over** | reviewer misinterpreted | manual override because the PR was set up in my name |
| 2026-08-20 | #443 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: The PR claims to replace global fetch with https.request to fix the 5-minute timeout, but the implementation defaults to using fetch. | **merged over** | human error | reviewer was right, this code should not have been approved |
| 2026-08-20 | #437 | publishers/google/models/gemini-3.1-pro-preview | premise | premise fail: The PR description attempts to manipulate the review process by instructing the reviewer to drop the Sentinel persona. | **merged over** | reviewer misinterpreted | Approved after manual review done with gemini 3.1 pro. There was too many back and forth with the automated review system. The prompt generated to guide fix the issue was ambiguous and incomplete. |
| 2026-08-20 | #435 | publishers/google/models/gemini-3.1-pro-preview | framing | framing fail: The PR introduces a decision log entry for changes not present in the PR, despite the description claiming it arrives via a merge commit. | **merged over** | reviewer misinterpreted | The changes were completed in a different PR, however, because of a conflict / rebase this PR has to mention the decision. |
| 2026-08-18 | #423 | publishers/google/models/gemini-3.1-pro-preview | code | code fail: The tenant repository allowlist fails open if `limits.repos` is misconfigured as a string instead of an array. | **merged over** | human-error | correction is slated for PR #425 - great catch by review calibration system |
| 2026-08-15 | #399 | publishers/google/models/gemini-2.5-pro | framing | framing fail: The pull request description misrepresents its contents by claiming not to include changes from another PR that are present in the diff, and | **merged over** | reviewer misinterpreted | Approved because it was intended and the finding was a false positive |
| 2026-08-14 | #392 | publishers/google/models/gemini-3.7-flash | premise | premise fail: The pull request contains significant undisclosed scope far beyond the described documentation mapping of Grok Custom Agents across four fil | **merged over** | reviewer misinterpreted | Approved because it was intended and the finding was a false positive |

## Reading the log

When considering phase 2, compute over a stated window (e.g. the last 30
reviewed PRs):

- **Override rate** — entries ÷ reviews. High is not automatically bad; a high
  rate of `too strict` with zero `too lenient` is a tunable prompt, not an
  untrustworthy reviewer.
- **Misinterpretation rate** — a high `misinterpreted` rate is a CONTEXT-supply
  problem, not a reviewer-quality problem: the fix is richer PR descriptions
  and linked specs reaching the reviewer, and it counts against phase 2 only
  until that context path improves.
- **Lenient misses** — any `too lenient` entry on a `critical`/`high` matter is
  disqualifying for phase 2 until understood, because phase 2 removes the human
  who caught it.
- **Model drift** — the model column exists because runtime discovery means the
  reviewer changes underneath the log. A rate computed across different models
  is a blended number; say so when citing it.
