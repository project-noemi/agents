# Control Design Principles

How to tell a control that protects something from one that only looks as if it does. [`GOVERNANCE.md`](../GOVERNANCE.md) says which controls an agent system needs: least privilege, execution confirmation, traceability. This document is about how to build them so they hold. Each principle names the failure it prevents, with an example from a production agent system. Examples are described by role, not by product.

Gardeners turning a repeated mistake into a durable control ([Agent Gardeners](agent-gardeners.md)) can use these principles as a review list.

## Controls must be real

### 1. A control that cannot be satisfied is not a control
A rule that blocks every legitimate action gets switched off in a hurry, the first time something real has to happen. A control switched off under time pressure is worse than one never switched on: the audit trail then records an exception nobody planned.

*Example.* A team of one person required that the approver of an outbound email differ from the person who requested it. No message could ever be sent. The working control was a human reading the rendered draft, the decider recorded on every approval, and a recorded commitment to enforce separation of duties the day a second person joined.

### 2. A label whose negative case is unreachable is not a control
A flag, attribute or status that can only ever hold one value protects nothing. It is a claim that a control exists. It also invites trust it has not earned.

*Example.* Stored chat turns carried `authority="instructor|observer"`, so the agent could treat bystanders' words as information. Once bystanders' words stopped being stored at all, every stored turn was an instructor's. The `observer` branch could never run, and the attribute was removed rather than kept as an apparent safeguard. If the storage policy widens again, the attribute comes back with that change.

### 3. Keep untrusted input out instead of labelling it safe
Telling a model to treat some text "as information only" is a prompt-level promise that a model may or may not keep. Not putting the text in front of the model at all is a property, not a promise.

*Example.* Messages from people who may not instruct the agent were first stored with a label. They are now replaced by a marker that carries no bytes the sender chose ([Conversation Memory in Shared Chats](../architecture/conversation-memory.md) §3).

### 4. Add a control with the change that needs it, not in advance
A control built for a case that does not exist yet is unexercised code that looks like protection. Add it as part of the change that creates the case, where it can be argued on its merits and tested against something real.

## Put controls where they cannot be bypassed

### 5. Make the mistake impossible to express, not just avoided
A rule that says "always pass the same value for both keys" is broken by the next caller. A function that returns both keys together cannot be called with mismatched ones. A tool with no recipient argument cannot be told to mail an attacker.

*Examples.*
- Conversation memory scope comes from one constructor that returns both keys at once.
- The agent's email tool takes a system-of-record id and has no field for an address ([Recipient Gate](../../skills/security/recipient-gate.md)).
- An approval button carries a record id and nothing else, so a tampered click can name a different record but never change what it does.

### 6. Put the fix at the boundary where the defect is
A defect has one place where fixing it costs nothing else. Fixing it anywhere else costs a real capability.

*Example.* A lookup's raw payload, names and email addresses included, was persisted in conversation memory. Removing the lookup tool, or filtering the agent's output, would each have broken something the agent is for. Redacting at the persistence boundary changed what is written down and nothing that is said.

### 7. Prefer a property of the deployment to code staying correct
"The cleanup job never touches the records" can be a promise the job's code keeps, or a fact about where the job runs. The fact survives a bug in the code.

*Example.* The retention job's container does not mount the volume that holds the business records, and a deployment test asserts that the volume is absent. The job could not delete a record even if its code tried.

### 8. Order checks from cheap to expensive, and pin the order
Anyone who can type in a channel can reach the event handler. Checks that cost nothing, such as allowlists, run before anything that costs something, such as a storage read or a model call. A structural test pins the order, because a reshuffle there widens what is read without failing any behavioural test.

## Fail safely

### 9. Ambiguity fails closed
When two readings are possible and either could be wrong, refuse and ask instead of choosing one.

*Examples.*
- An unset or misspelled environment name refuses to start, rather than defaulting to "not production" ([Environment Modes](../architecture/environment-modes.md) §1).
- A contact with several email addresses and none marked primary is refused, not guessed.
- An approval made in rehearsal mode refuses to publish live, and the reverse ([Human-Approval Gates](../../guardian-layer/approval-gates.md) §4).
- An empty allowlist means nobody, never everyone.

### 10. A bad configuration changes nothing
A malformed settings file, an unknown key or a missing required setting keeps the last good state and reports the problem. It never reads as "everything on" ([Capability Configuration That Only Subtracts](../architecture/capability-configuration.md) §3).

### 11. Different things get different rules
A rule written for "old data" in general destroys whatever it was not written for.

*Example.* Conversations, which may hold third parties' personal data, expire after a fixed time. Approval and publication records hold no third-party data and are the only proof of what was approved, so they never expire. One retention rule for both would have deleted the records and kept the personal data.

### 12. Do not depend on people following a rule to keep a system tidy
A control that works only if everyone remembers to use the right channel, folder or label is broken by the first person in a hurry.

*Example.* Splitting the agent's chat into a "campaigns" channel and a "conversation" channel would have let retention differ per channel. It was rejected because it made people responsible for keeping a database tidy.

## Keep controls observable

### 13. Assert silent, permanent failures; do not leave them to review
If a failure would be silent and could not be undone, a reviewer noticing it is not enough. Write a test that fails.

*Example.* A test runs the retention sweep with every conversation expired and asserts that every business record survives.

### 14. Prove the check can fail
A check that has never failed may never fire. Keep a negative test: a deliberately forbidden tool name the wiring census must reject, a forged approval id the gate must refuse.

*Example.* A forbidden-tool pattern used only `-` as a word boundary, so a tool named with `_` passed. A negative test with an underscore-named fake now pins that the pattern catches it.

### 15. A check that never runs can never satisfy a requirement
A required status check that is skipped on the very pull requests it is meant to gate cannot pass. Either the merge is blocked forever, or someone removes the requirement. Require each check only where it runs.

### 16. Watch for absence, not only for failure
A scheduled control that stops running produces no error, only silence. Alert when it has not reported for longer than its schedule allows.

*Example.* A missed retention run is skipped outright by some schedulers, not replayed. The sweep logs one line per run, and an alarm fires when no line has arrived for two schedule periods.

### 17. Keep the warning channel quiet on clean runs
If every normal run produces warnings, people stop reading them, and the real refusal arrives as one more warning. Log routine activity, including routine policy checks that pass, at an informational level, and keep warnings for things a person must read ([`AGENTS.md`](../../AGENTS.md), "Internal Tool & Service Audit Logs").

## A short checklist for a new control

- Can it be satisfied by legitimate work today? (§1)
- Can every branch it introduces actually occur? (§2, §4)
- Does it keep untrusted input out, or only label it? (§3)
- Is the mistake impossible to express, or only discouraged? (§5)
- Is it at the boundary where the defect is, and does it survive a bug in the code around it? (§6, §7)
- What does it do with an ambiguous or broken input? (§9, §10)
- Is there a test that fails when it fails, and a negative test showing it can fire? (§13, §14)
- Will anyone notice if it stops running? (§15, §16)

## Related

- [`GOVERNANCE.md`](../GOVERNANCE.md): the controls an agent system needs.
- [Agent Gardeners](agent-gardeners.md) and the [correction hierarchy](../examples/codebase-as-memory.md): turning repeated mistakes into controls.
- [Human-Approval Gates](../../guardian-layer/approval-gates.md): these principles applied to approvals.
