# Your Agent Is You, As Far As Your Bank Is Concerned

**Project NoéMI — Workshop Handout**
**For NoéMI Week 3 — Discernment: Test the Safeguards (companion to the Doorman, 1Claw and Search-training workshops)**
**Audience:** business leaders and practitioners · **Length:** 60 minutes

> The core NoéMI point: an agent that signs in with your credentials is not a delegate with its own authority. To the service on the other side, it is you — including when it misunderstands you.

**Attribution:** This handout was prepared jointly: the project owner provided the idea and direction, Muse (Meta) researched the public sources and assembled the draft, and the project owner reviewed, approved, and corrected it before publication.

## 1. Hook — 5 minutes: Whose name is on the transaction?

Ask the room: if your agent moved money out of the business account overnight, whose transaction would the bank say it was — the agent's, or yours?

Then ask the harder follow-up: where is that permission written down — the classes of action the agent may take, the accounts it may touch, the limits, and the way the permission is revoked?

Most rooms have an answer to the first question only after they think about it, and no written answer to the second at all. That gap is the whole workshop. Two safeguards are already familiar:

- **Guard the action** — a small checker watches what a larger agent is about to do and escalates the suspicious cases to a human (the Doorman workshop).
- **Guard the secret** — credentials live in a vault and reach the agent only as short-lived, scoped tokens, never as raw values in context or logs (the 1Claw workshop).

This workshop adds the missing third leg:

- **Guard the authority** — decide, in advance and in writing, which classes of action an agent may take at all, under whose identity, with what limits, and how that permission is revoked.

The first two reduce the chance of a bad action. The third decides who owns the consequences when one happens anyway.

## 2. Why banks are saying this out loud — 10 minutes

Built from two public bank sources (see Sources). No other figures, dates, or claims are used.

Banks have begun publishing the same warning in plain language. The Association of Banks in Malaysia and the Association of Islamic Banking and Financial Institutions Malaysia jointly urged customers on 11 December 2026 never to share online-banking usernames, passwords, PINs or one-time passwords with anyone, and specifically warned against giving banking credentials or bank information to AI agents, chatbots, browser extensions or apps, because letting an agent log in or act on a customer's behalf can expose the account to unauthorised access and transactions.

Pinnacle Financial Partners makes the mechanism explicit: sharing online banking credentials with an AI agent is similar to sharing them with another person, and once handed over, the customer may lose visibility and control over how they are used. Its recommendation is not to share banking credentials with AI tools, and, where a connection is genuinely needed, to prefer a trusted aggregation provider designed for limited, read-only access over a route that can transact.

Read those two statements together and a governance rule falls out:

> Convenience access and transaction authority are different permissions. Granting the first must never silently grant the second.

**The sentence to leave on the board:** *If the agent acts with your credentials, the bank sees your action — so the grant has to be written like one.*

## 3. The four questions to ask before any agent touches money — 20 minutes

### 1. Whose identity is it using?

If the agent presents a human's username, password, session or one-time code, the resulting action is indistinguishable from the human's own. Prefer, in order: the service's own in-product assistant running inside its controls; a scoped, revocable integration token issued to the agent or application; a read-only aggregator; and only as a last resort, a human completing the sign-in and the consequential step themselves.

Never put a raw password, PIN or one-time code in a prompt, a document, a ticket or a chat.

### 2. Which class of action is allowed?

Write the boundary down before the first run:

| Class | Examples | Default |
| --- | --- | --- |
| Read | Balances, statements, due dates | Allow through scoped read-only access |
| Prepare | Draft a payment, assemble a reconciliation, flag an anomaly | Allow; a human reviews the artefact |
| Commit | Send money, change payees, alter limits, sign, submit | Human executes or explicitly approves each instance |
| Expand authority | Add users, connect new accounts, raise limits, share credentials | Never delegated to the agent |

"Help with my finances" is not a permission. A class, an account, a limit and an expiry date are.

### 3. What are the limits and the kill switch?

Cap amount, frequency, payees and time window where the platform supports it. Turn on transaction alerts. Know, before you need it, exactly where to revoke the token, disconnect the integration and rotate anything the agent could have seen. Test the revocation path once with a dummy connection; an untested kill switch is a hope, not a control.

### 4. What evidence will exist afterwards?

Require a log that answers: which agent and version acted, under which grant, on whose instruction, what it read, what it prepared, what a human approved, and what the service confirmed. If the only record is a chat transcript, the business cannot reconstruct the decision — and neither can the bank.

## 4. Workshop exercise — 20 minutes

Dummy data only. No real account numbers, credentials, one-time codes or statements in the room, in prompts, or in screenshots.

1. Pick one real workflow, such as paying suppliers or reconciling expenses.
2. List every step the agent would take, then label each step read, prepare, commit or expand authority.
3. For every commit step, name the human approver and the exact artefact they approve — amount, payee, account and date, not a summary of them.
4. Replace every credential handoff in the design with a scoped token, read-only feed or human-completed sign-in. If none exists, the step stays manual; record that as a design decision, not a failure.
5. Write the revocation drill: who revokes, where, in what order, and how the team confirms the agent can no longer act.
6. End by drafting the one-paragraph policy a new employee could follow without asking anyone what the agent is allowed to do.

## 5. Facilitator notes — 5 minutes

- The point is not "never let agents near finance." Read-only analysis and well-prepared drafts are where agents earn their keep. The point is that transaction authority needs its own explicit grant.
- Expect the objection that approval prompts slow everything down. Ask which step is actually slow: reading a prepared payment with the amount and payee in front of you takes seconds; unwinding an unauthorised one takes weeks.
- Connect the exercise back to prompt injection: an agent that can be talked into acting by content it reads must not also hold standing authority to move money. Guarding the action and guarding the authority are complements, not substitutes.
- Pair this with the other Week 3 workshops: Doorman guards the action, 1Claw guards the secret, Search-training guards the policy default — and this session guards the authority under which money moves.

## 6. NoéMI mapping — take-home

- **AI TRiSM:** Trust, Risk and Security Management — this is the fourth concrete example to point to, next to Doorman, 1Claw and Search-training, and the first one about delegated authority over money rather than about the agent, its secrets, or a platform setting.
- **Week 3 Discernment:** run the section 4 exercise as the red-team exercise. The team that can classify every step of a money workflow, name the approver for each commit step, and show a tested revocation path has done the work.
- **Guardian Layer:** the commit class is where human-approval gates belong, and the written grant — class, account, limit, expiry — is governance as a document the Guardian's audit log can be checked against.
- **Phase 0 Security Baseline:** add "agent financial authority classified, limited and revocable" to the baseline checklist, next to "secrets in a vault", "agent watched by a guardian" and "model-training settings reviewed".

**One authority action:** pick one workflow where an agent touches money, classify every step as read, prepare, commit or expand authority, and write the grant down — class, account, limit and expiry — before the agent's next run.

---

## Sources

- Association of Banks in Malaysia / AIBIM, "Customers urged to keep online banking credentials secure, including from artificial intelligence applications (AI Apps)", 11 December 2026: https://www.abm.org.my/press-releases/customers-urged-to-keep-online-banking-credentials-secure-including-from-artificial-intelligence-applications-ai-apps/ — the source for the warning against sharing banking credentials with AI agents, chatbots, browser extensions or apps.
- Pinnacle Financial Partners, "Think Twice Before Giving an AI Agent the Keys to Your Bank Account": https://www.pnfp.com/learning-center/fraud-and-security/safe-online-practices-for-consumers/think-twice-before-giving-an-ai-agent-the-keys-to-your-bank-account/ — the source for the credential-sharing mechanism and the preference for limited, read-only aggregation over transacting routes. No figure was invented.
