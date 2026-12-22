# Project Knowledge Records

Where a piece of writing belongs in a product repository that agents work in, and what each kind of record has to carry so the next person or agent can trust it.

This library keeps its own knowledge in three files: [`DECISION_LOG.md`](../DECISION_LOG.md), [`REQUIREMENTS.md`](../REQUIREMENTS.md) and [`CLARIFICATIONS.md`](../CLARIFICATIONS.md), maintained by the [Doc agent](../../agents/product/doc.md). Those files and their conventions are unchanged by this guide. It is for the repositories built *with* the library: a product with code, a deployment and an owner who answers questions. Those repositories need the same three records plus a list of work, and they get them wrong in predictable ways. Starting files are in [`templates/project-knowledge/`](../../templates/project-knowledge/).

## 1. Route by what the thing is, not by how big it is

| The thing is | It goes in | Edited later? |
|---|---|---|
| A choice someone made, with options they rejected | a **decision record** | Never. A changed mind is a new record that supersedes it. |
| Something that must be true of the system | a numbered **requirement**, with its build state | Yes, whenever reality changes. |
| A question nobody in the repository can answer | a **clarification**, with the answer left blank | Evidence is appended; it closes by being answered. |
| Work nobody has done yet | the **work list** (a TODO file or a go-live tracker) | Yes, in place, as items close. |

The test that separates the last two rows is *what the blocker is*. If the blocker is an **answer**, it is a clarification. If it is **effort**, it is work. The two failure modes are opposite: a task filed as a question looks blocked when anyone could just do it, and a question filed as a task looks neglected when no amount of work moves it.

Size is not the test. A one-line choice with a rejected alternative is a decision record. A large piece of work with no open choice in it is a work item.

## 2. Decision records

A decision record keeps the reasoning that the code cannot show. Code shows only the design that won. Without the record, every rejected design looks like a fresh good idea to the next reader, including the people who already rejected it.

- **It names who made the call.** That is the person who decided, not whoever wrote the record or the code. Use the identifier commits and pull requests already show, such as a source-control login, rather than a legal name, so the record adds no personal data. Where the decider cannot be recovered, the record says so and the gap becomes a clarification.
- **It records the rejected options.** They are most of the value. Each gets a heading and the reason it lost.
- **It is never edited to match reality.** A reversed decision gets a new record, and the old one is marked superseded by it. A consequential correction of fact is appended as a dated note, never folded into the text. Rewriting a record erases what it exists to preserve.
- **Its status says whether it was built.** *Accepted, not built* is a real and common state. A decision is not an implementation, and a reader must be able to tell the two apart.
- **It cites its sources rather than absorbing them.** Design documents stay where they are and stay editable. The record carries the choice, the reasoning and what lost.

**Layout.** A single append-only log, as this library uses, keeps everything in one file and one search. One file per record, numbered `NNNN-statement-of-the-decision.md` with an index table, gives each decision a stable link and a status visible at a glance, which suits a repository with many superseded designs. Either way, a number once used is never reused. Two branches in flight can claim the same number. The second to merge renumbers before merging, never after: a citation that silently changes meaning is worse than none.

**Titles state the decision.** "Refunds over the limit need a second approver" can be checked against the code. "Refund approvals" cannot.

## 3. Requirements

The requirements file is the counterpart of the decision records: it *is* edited whenever reality changes. Read together, they answer two different questions: what must be true now, and why it is that and not something else.

- **Numbered, never renumbered.** Requirements are cited as `§N`. New ones are appended. A withdrawn requirement keeps its number and says *Withdrawn*.
- **Every requirement carries a build state.** For example *Built*, *Built, switched off*, *Partly built* (saying which part does not hold), *Not built* or *Withdrawn*. "Built and switched off by configuration" is a different thing from unfinished, and the state makes the difference visible.
- **It cites the decision that settled it.** The decision holds the reasoning; the requirement holds only the obligation.
- **A shortfall goes in a known-limitations register in the same file**, not in a separate document that drifts. Each limitation names the requirement it falls short of. When it is fixed, it moves to a remediated section instead of disappearing.

## 4. Clarifications

- **A blank answer is what makes a question open.** A count of open questions at the top of the file is updated in the same edit that adds or closes one.
- **An agent never answers on the owner's behalf.** It may gather evidence and lay out the options. The answer field stays blank until a person fills it.
- **It says what answering it unblocks.** That is the work the answer releases, written as a description. The library's own template carries an `🤖 Agent Action Prompt` field for the same purpose. A repository whose pull requests pass through a reviewer that treats file content as untrusted may prefer the descriptive form: an imperative addressed to an agent, inside a file on a branch, is the shape such a reviewer is built to flag.
- **New evidence is appended in place**, as a dated note under the question. A question sharpened by months of evidence is more useful than a clean one.
- **It closes by being removed**, with a dated line in a status section saying what the answer was. A consequential answer becomes a decision record whose context names the question it resolves.

## 5. The work list

A TODO file or a go-live tracker is a living list, edited in place, not a record. Two things keep it honest:

- **Each item says when it is needed, not only how important it is.** A priority (blocker, before traffic, hardening, backlog) and a timing tag (now, decide first, at deploy, after launch) answer different questions. An item tagged "decide first" is a decision waiting to be made, and usually also a clarification.
- **Items blocked on someone else are kept apart** and cross-referenced to the clarification that holds the question, rather than moved or duplicated.

## 6. The three records cite each other

A decision names the question it resolves. A requirement names the decision behind it. A limitation names the requirement it falls short of. Those citations are the seam between the files: without them, the reasoning for an answer and the question it answers drift apart.

Nothing in the files enforces this. A link check over the three catches a broken citation, but not a missing one. A reviewer, human or agent, asks of every change to these files: which record does this cite, and does that record still say what this one claims?

## 7. Telling agents where things go

An agent puts a learning wherever its persona says, unless the repository tells it otherwise. The Bolt, Sentinel and Architect coding personas in this library write their journal to `docs/DECISION_LOG.md` in the repository being worked on. A product repository that keeps decisions elsewhere, or keeps all four records, says so in its own `AGENTS.md`, so the agent reads the routing before it writes. The [templates README](../../templates/project-knowledge/README.md) has a paragraph to copy.

## Related

- [Agent Gardeners](agent-gardeners.md) and the [correction hierarchy](../examples/codebase-as-memory.md): turning repeated mistakes into controls, recorded as decisions.
- [Control Design Principles](control-design-principles.md): §4, add a control with the change that needs it, is a decision-record habit as much as a control one.
- [Doc agent](../../agents/product/doc.md): maintains this library's own three files.
