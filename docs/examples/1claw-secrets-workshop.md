# 1Claw: Where Your Agent's Secrets Actually Live

**Project Noemi — Workshop Handout**
**For Noemi Week 3 — Discernment: Test the Safeguards (companion to the Doorman workshop)**
**Audience:** business leaders and practitioners · **Length:** 60 minutes

> The core Noemi point: an agent cannot leak a secret it never had. The cheapest place to stop a leak is before the secret ever reaches the agent.

## 1. Hook — 5 minutes: Find the secret in 60 seconds

Put a small demo repo on screen. Ask the room to find every place a single API key appears:

- `.env` in the project folder
- pasted into a chat / context window to "help the agent debug"
- written into a log line by a helpful error message
- sent to a model as part of a prompt

Most rooms find the `.env` and miss the rest. That is the whole workshop: secrets do not live in one place. They live everywhere the agent works.

## 2. What 1Claw is — 10 minutes

- An agent template from Pinata, announced 21 April 2026, built around one observation: most agents expose API keys in `.env` files, context windows, logs and model calls.
- 1Claw fixes it at the root: secrets live in an HSM-backed vault, are fetched at runtime with short-lived tokens, and nothing sensitive sits in context or logs.
- Every LLM call is routed through a proxy that strips sensitive data and blocks prompt injection before it reaches the model.

**The three places secrets leak, in plain language:**

1. **At rest** — a key saved in a file, a repo, a shared drive, or a chat history.
2. **In transit** — a key copied into a prompt, a log, or a tool call on its way to the model.
3. **In action** — an agent that *has* the key deciding, on its own, to send it somewhere.

1Claw covers the first two. Doorman covers the third. Teach them as a pair, never as alternatives.

## 3. The hard problem: convenience vs. containment — 10 minutes

Ask the room why teams put keys in `.env` files in the first place: it works, it is fast, and everyone on the team does it.

Then walk through what that convenience costs once an agent is in the loop:

- A human reads a `.env` file and knows not to paste it anywhere. An agent reads it as *context* — and context is exactly what gets sent to the model, logged, and quoted back in summaries.
- A key in a prompt is no longer a secret the team controls. It is text in a model call, and model calls are logged, cached, and sometimes reviewed by people who should never see it.
- Rotating a leaked key is not the fix. The fix is asking why the agent had the key at all.

**The question to leave on the board:** *Does this agent need the secret itself, or does it only need the result of using it?* If it only needs the result, the secret should stay in the vault and the work should happen behind the proxy.

## 4. How the 1Claw pattern works — 15 minutes

Four moves, each one teachable on its own:

1. **Vault, not file.** Secrets live in an HSM-backed vault. No key is stored in the repo, in a `.env` file, or in a shared doc.
2. **Fetch at runtime, briefly.** The agent fetches a secret only when it needs it, with a short-lived token. When the task ends, the token ends.
3. **Nothing in context or logs.** The secret is never pasted into a prompt, a context window, or a log line. If a log would contain it, the log is the bug.
4. **Proxy every model call.** LLM calls go through a proxy that strips sensitive data and blocks prompt injection before the call reaches the model — so an injected instruction in a fetched page never gets a chance to ask for the secret.

**Contrast to teach:** a secrets manager that only stores keys well still fails if the agent pastes the key into its next prompt. Storage is not the whole problem. The path from vault to model is the problem, and that path is what the proxy guards.

**Mapping to what Noemi already has:** the repo's `examples/secure-secret-management/` demo is the natural home for the hands-on version of this pattern. This handout does not replace it — it gives facilitators the story and the exercises around it.

## 5. Live demo script — 20 minutes

Use dummy secrets only, in an isolated repo. Never use real credentials, real API keys, or a real `.env` file.

1. **The leak, unguarded:** an agent summarises a repo that contains a fake `.env`. Show the key appearing in the agent's output and in its log.
2. **The vault version:** same task, secret fetched at runtime with a short-lived token. Show the agent completing the work without the key ever appearing in context or logs.
3. **The proxy at work:** the agent fetches a page containing a hidden instruction to exfiltrate a credential. Show the proxy stripping the sensitive data and blocking the injection before the model call.
4. **The log audit:** open the logs from steps 2 and 3 and search for the dummy secret. Finding nothing is the passing result — say so out loud, so the room learns what "good" looks like.
5. **The rotation test:** revoke the short-lived token mid-demo and show the agent failing closed — it stops and asks a human, instead of reaching for a saved copy of the key.

Facilitator notes:

- If any step shows the dummy secret in output or logs, stop and treat that as the lesson, not a glitch. The point is that the leak is visible.
- Keep the dummy secret obviously fake (for example, `sk-dummy-0000`) so nobody mistakes it for a real credential.
- Pair this demo with the Doorman demo: run 1Claw first, then show Doorman catching the agent that still tries to act on a secret it should not have.

## 6. Connect to Doorman — 5 minutes

From the Doorman workshop: Doorman watches the agent in action — it flags secret reads, outbound sends, and sequences where a read is followed by a send, and holds sensitive calls for human approval.

The pair, in one sentence each:

- **1Claw protects the secrets at rest and in transit** — vault, short-lived tokens, nothing in context or logs, proxy in front of the model.
- **Doorman protects the agent in action** — watching what it reads and is about to run, and stopping it before it leaks or follows an injection.

A business that installs only one of them has half a perimeter. The workshop's take-home is the pair, installed together, as the Phase 0 Security Baseline.

## 7. Noemi mapping — take-home

- **Phase 0 Security Baseline:** 1Claw + Doorman as the perimeter — secrets never in context, agent never unwatched.
- **Week 3 Discernment:** run the log audit (step 4 above) as the red-team exercise. The team that can prove its logs contain no secrets has done the work.
- **Guardian Layer:** vault + proxy + rules + human approval, not just a sandbox. A sandbox limits where an agent can go; it does not stop the agent pasting a key into a prompt.
- **AI TRiSM:** Trust, Risk and Security Management — this is the second concrete example to point to, next to Doorman.

**One Monday action:** pick one agent the team actually uses, find every place its API key appears (file, prompt, log, chat history), and count them. That count is their exposure — and the vault is what brings it to zero.

---

## Sources

Pinata's published announcements:

- Pinata, ["Announcing the 1Claw Agent Template,"](https://pinata.cloud/blog/announcing-the-1claw-agent-template/) 21 April 2026
- Pinata, ["Introducing Doorman,"](https://pinata.cloud/blog/introducing-doorman-bring-security-to-where-your-agents-already-work/) 20 October 2026 (for the Doorman pairing in section 6)
- Pinata, ["How we trained a small model to tell a prompt injection from a quote,"](https://pinata.cloud/blog/how-we-trained-a-small-model-to-tell-a-prompt-injection-from-a-quote/) 20 October 2026 (for the Doorman pairing in section 6)
