# Override evidence — rule `premise.speculative-workflow`

Seeded automatically from `/override` comments (docs/AI_REVIEW_OVERRIDE.md).
Each entry is a snapshot taken when the override was accepted; editing or
deleting the original comment does not change it. This file records
evidence only. It changes no reviewer behavior. A human decides any tuning.

<!-- override-evidence key="project-noemi/agents#7908263813#premise.speculative-workflow#1" -->
### project-noemi/agents#891 — @to-eszti — 2026-12-21T09:53:57Z

- Layer 1 (premise) · rule `premise.speculative-workflow` · **one-off**
- Source PR: https://github.com/project-noemi/agents/pull/891 · comment: https://github.com/project-noemi/agents/pull/891#issuecomment-7908263813
- Reason: "Required deliverable of the PTE MIK HU3.7 course assignment (sanitized n8n workflow in docs/n8n-workflows/), labelled as a lab template; not a speculative feature."
- Snapshot taken 2026-12-21T09:54:33.029Z from the comment-created event; body sha256 `62215774966a0dc6c2618988e01ee697a00795ba23fc632bdd5e808fa1cadadf`

Comment text at acceptance (verbatim):

```text
Overriding the premise gate: this workflow is the required deliverable of a course assignment (PTE MIK, HU3.7 Accelerator), which asks students to share their sanitized, scaled event-driven n8n workflow in `docs/n8n-workflows/`. The need is the assignment itself, and the file is explicitly labelled a lab template. Running the remaining gates.

/override layer=1 rule=premise.speculative-workflow sha=92f2abed8427af1d12de4f10c7774a75a18bd9fa reason="Required deliverable of the PTE MIK HU3.7 course assignment (sanitized n8n workflow in docs/n8n-workflows/), labelled as a lab template; not a speculative feature." one-off

```

```json
{
  "rule": "premise.speculative-workflow",
  "layer": 1,
  "gate": "premise",
  "one_off": true,
  "reason": "Required deliverable of the PTE MIK HU3.7 course assignment (sanitized n8n workflow in docs/n8n-workflows/), labelled as a lab template; not a speculative feature.",
  "reason_quality": "ok",
  "security_review_required": false,
  "sha_given": "92f2abed8427af1d12de4f10c7774a75a18bd9fa",
  "author": "to-eszti",
  "comment_id": 7908263813,
  "comment_url": "https://github.com/project-noemi/agents/pull/891#issuecomment-7908263813",
  "comment_created_at": "2026-12-21T09:53:57Z",
  "comment_body": "Overriding the premise gate: this workflow is the required deliverable of a course assignment (PTE MIK, HU3.7 Accelerator), which asks students to share their sanitized, scaled event-driven n8n workflow in `docs/n8n-workflows/`. The need is the assignment itself, and the file is explicitly labelled a lab template. Running the remaining gates.\n\n/override layer=1 rule=premise.speculative-workflow sha=92f2abed8427af1d12de4f10c7774a75a18bd9fa reason=\"Required deliverable of the PTE MIK HU3.7 course assignment (sanitized n8n workflow in docs/n8n-workflows/), labelled as a lab template; not a speculative feature.\" one-off\n",
  "comment_body_sha256": "62215774966a0dc6c2618988e01ee697a00795ba23fc632bdd5e808fa1cadadf",
  "source_repo": "project-noemi/agents",
  "source_pr": 891,
  "source_pr_url": "https://github.com/project-noemi/agents/pull/891",
  "source_pr_title": "feat(workflows): add secure advanced ticket router",
  "source_head_sha": "92f2abed8427af1d12de4f10c7774a75a18bd9fa",
  "snapshot_at": "2026-12-21T09:54:33.029Z"
}
```
