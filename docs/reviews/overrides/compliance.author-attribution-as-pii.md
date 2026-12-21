# Override evidence — rule `compliance.author-attribution-as-pii`

Seeded automatically from `/override` comments (docs/AI_REVIEW_OVERRIDE.md).
Each entry is a snapshot taken when the override was accepted; editing or
deleting the original comment does not change it. This file records
evidence only. It changes no reviewer behavior. A human decides any tuning.

<!-- override-evidence key="project-noemi/agents#7908264341#compliance.author-attribution-as-pii#4" -->
### project-noemi/agents#919 — @to-eszti — 2026-12-21T09:53:59Z

- Layer 4 (compliance) · rule `compliance.author-attribution-as-pii`
- Source PR: https://github.com/project-noemi/agents/pull/919 · comment: https://github.com/project-noemi/agents/pull/919#issuecomment-7908264341
- Reason: "Self-attribution by the PR author of his own course project is authorship credit, not third-party personal data."
- Snapshot taken 2026-12-21T09:54:37.524Z from the comment-created event; body sha256 `4ccdc42a7c17528777247a56fc6ffc1b126fb991ff50f22e7968a26d75b5b2d0`

Comment text at acceptance (verbatim):

```text
The compliance finding is a false positive. The name and GitHub handle on line 7 are the author's own attribution of his final project (PTE Project NoéMI), written by him into his own contribution. That is authorship credit, not personal data about a third party collected or processed by the agent, and the spec's Data Inventory keeps all operational data (company profile, tender notices, Telegram credentials) out of the repository.

/override layer=4 rule=compliance.author-attribution-as-pii sha=fec7540f82339b36e94ca5f2687b285076946642 reason="Self-attribution by the PR author of his own course project is authorship credit, not third-party personal data."

```

```json
{
  "rule": "compliance.author-attribution-as-pii",
  "layer": 4,
  "gate": "compliance",
  "one_off": false,
  "reason": "Self-attribution by the PR author of his own course project is authorship credit, not third-party personal data.",
  "reason_quality": "ok",
  "security_review_required": true,
  "sha_given": "fec7540f82339b36e94ca5f2687b285076946642",
  "author": "to-eszti",
  "comment_id": 7908264341,
  "comment_url": "https://github.com/project-noemi/agents/pull/919#issuecomment-7908264341",
  "comment_created_at": "2026-12-21T09:53:59Z",
  "comment_body": "The compliance finding is a false positive. The name and GitHub handle on line 7 are the author's own attribution of his final project (PTE Project NoéMI), written by him into his own contribution. That is authorship credit, not personal data about a third party collected or processed by the agent, and the spec's Data Inventory keeps all operational data (company profile, tender notices, Telegram credentials) out of the repository.\n\n/override layer=4 rule=compliance.author-attribution-as-pii sha=fec7540f82339b36e94ca5f2687b285076946642 reason=\"Self-attribution by the PR author of his own course project is authorship credit, not third-party personal data.\"\n",
  "comment_body_sha256": "4ccdc42a7c17528777247a56fc6ffc1b126fb991ff50f22e7968a26d75b5b2d0",
  "source_repo": "project-noemi/agents",
  "source_pr": 919,
  "source_pr_url": "https://github.com/project-noemi/agents/pull/919",
  "source_pr_title": "feat(operations): add procurement-monitor agent specification",
  "source_head_sha": "fec7540f82339b36e94ca5f2687b285076946642",
  "snapshot_at": "2026-12-21T09:54:37.524Z"
}
```
