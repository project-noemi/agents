# Project Knowledge Templates

Starting files for the four records a product repository keeps about itself. The reasoning behind each, and the rule for choosing between them, is in [Project Knowledge Records](../../docs/governance/project-knowledge.md).

| File | Copy to | Holds |
|---|---|---|
| [`decision-record.md`](decision-record.md) | `docs/decisions/NNNN-statement-of-the-decision.md` | One choice, who made it, and what was rejected. Never edited; superseded. |
| [`decisions-index.md`](decisions-index.md) | `docs/decisions/README.md` | The conventions and the index of every record. |
| [`requirements.md`](requirements.md) | `docs/requirements.md` | Numbered obligations, each with a build state, and the known-limitations register. |
| [`clarifications.md`](clarifications.md) | `docs/clarifications.md` | Open questions, answers left blank for a person. |
| [`go-live.md`](go-live.md) | `docs/go-live.md` or `docs/TODO.md` | The work list: priority, timing, status. |

A repository that prefers a single append-only decision log, as this library keeps in [`docs/DECISION_LOG.md`](../../docs/DECISION_LOG.md), uses `decision-record.md` as the shape of one entry and skips the index.

Placeholders are in `<angle brackets>`. Delete the guidance comments once the file has real content.

## Paragraph for the product repository's `AGENTS.md`

Agents write wherever their persona tells them unless the repository says otherwise. Copy this into the product repository's `AGENTS.md` and adjust the paths:

```markdown
## Where a piece of writing belongs

Choose by what the thing is, not by how big it is:

- A choice someone made, with options they rejected: a new record in `docs/decisions/`,
  naming who made the call. Never edit an existing record to match reality; supersede it.
  Agent journal entries that record a decision go here too.
- Something that must be true of the system: a numbered entry in `docs/requirements.md`,
  with its build state and a citation of the decision that settled it. Append; never renumber.
  A shortfall goes in that file's known-limitations register.
- A question nobody in the repository can answer: `docs/clarifications.md`, with the answer
  left blank. Do not answer it on the owner's behalf. If the blocker is effort rather than an
  answer, it is work, not a question.
- Work nobody has done yet: `docs/go-live.md` (or `docs/TODO.md`).
```
