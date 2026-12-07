# Go-live tracker

Everything standing between this repository and production. A living list, edited in place as items close. The decisions it rests on are in [`decisions/`](./decisions/); open questions are in [clarifications](./clarifications.md).

## How to read this

**Priority**: how much it matters.

| | Meaning |
|---|---|
| **P0** | Blocker. Going live without it is unlawful, broken or impossible. |
| **P1** | Must close before the affected part carries real traffic. |
| **P2** | Hardening. Survivable at launch, wanted within weeks. |
| **P3** | Backlog. Real, but survivable indefinitely. |

**When**: the moment it needs doing.

| Tag | Meaning |
|---|---|
| `NOW` | Can be done in the repository today. |
| `DECIDE-FIRST` | A decision has to be made before any work can start. Usually also a clarification. |
| `PRE-<MILESTONE>` | Before a named milestone, such as the first real message to a customer. |
| `AT-DEPLOY` | On the live environment: infrastructure, DNS, secrets, configuration, loading real data. |
| `POST-LAUNCH` | After go-live, ongoing. |

**Status**

| Mark | Meaning |
|---|---|
| ✅ | Done. Change landed, tests cover it. |
| 🟡 | Partly done. The item says what is left. |
| ⬜ | Not started. |

## Items

| # | Item | Priority | When | Status | Notes |
|---|---|---|---|---|---|
| 1 | <What has to be true or done> | P<N> | `<TAG>` | ⬜ | <Requirement §N, decision NNNN or the pull request that closes it.> |

## Blocked on someone else

<!-- Items no one in the repository can move. Each cross-references the clarification that holds the question, rather than repeating it. -->

- **<Item>**: waiting on <role>. See clarification [<YYYY-MM-DD>] (<title>).
