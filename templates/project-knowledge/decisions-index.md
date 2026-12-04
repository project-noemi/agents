# Decisions

A record of choices that shaped this system: what was decided, why, who decided it, and what was rejected. The code shows only the design that won; these records keep the ones that lost, so they are not proposed again as new ideas.

## Conventions

- **Numbered and never renumbered.** A number, once used, belongs to that decision. If two branches claim the same number, the second to merge renumbers before merging.
- **Never edited to match reality.** A reversed decision gets a new record, and the old one is marked `Superseded by NNNN`. A correction of fact is appended as a dated note.
- **Status is one of:** `Accepted` · `Accepted, built` · `Accepted, not built` · `Superseded by NNNN` · `Rejected`. A decision is not an implementation.
- **Every record names who decided**, by source-control login, never by legal name. Where the decider is not recoverable, the record says so and the gap becomes a question in [clarifications](../clarifications.md).
- **Rejected options are recorded**, each under its own `## Rejected: <the option>` heading.
- **A record cites its sources rather than absorbing them.** Design documents stay where they are and stay editable.
- **Filenames state the decision:** `0016-refunds-over-the-limit-need-a-second-approver.md`, not `0016-refunds.md`.

New records start from the [decision record template](<path to the template, or remove this line>).

## Index

<!-- One row per record, appended. Update the status column when a record is superseded. -->

| | Decision | Status | Date |
|---|---|---|---|
| [0001](./0001-<slug>.md) | <The decision, as a sentence> | <Status> | <YYYY-MM-DD> |
