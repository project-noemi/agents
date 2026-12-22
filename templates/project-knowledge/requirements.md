# Requirements

What this system must do, numbered so it can be cited, and marked with whether it is actually built.

This file is edited whenever reality changes. It is the counterpart of [`decisions/`](./decisions/), which is never edited. Read together they answer two questions: what must be true now, and why it is that and not something else.

## How to read a requirement

- **Requirements are cited as `§N`.** A number, once used, belongs to that requirement. New requirements are appended; nothing is renumbered.
- **Every requirement carries a state:**

  | State | Meaning |
  |---|---|
  | **Built** | Implemented and reachable in the running product. |
  | **Built, switched off** | Implemented and tested, but switched off by configuration today. |
  | **Partly built** | Some of it holds; the entry says which part does not. |
  | **Not built** | Decided or required, with no implementation. |
  | **Withdrawn** | No longer required, and its code is removed. Kept so the number stays put. |

- **Where a decision settled a requirement, the requirement cites it.** The decision is the reasoning; the requirement is only the obligation.

---

## Core requirements

### <Area>

1. **<The obligation, as one sentence.>** *<State>* · decision [<NNNN>](./decisions/<NNNN-slug>.md).
   <What holds it in place: the code path, and the test that fails if it stops holding.>

<!-- Append new requirements with the next number. A withdrawn one keeps its number and says "Withdrawn". -->

## Current known limitations

<!-- A shortfall against a requirement. Each names the requirement it falls short of. -->

- **<The limitation.>** Falls short of §<N>. <What does not hold, since when, and what it would take.>

### Remediated (archive)

<!-- A fixed limitation moves here with the date and the change that fixed it, rather than disappearing. -->
