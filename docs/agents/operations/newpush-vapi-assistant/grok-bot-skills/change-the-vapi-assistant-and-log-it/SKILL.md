---
name: change-the-vapi-assistant-and-log-it
description: Use whenever a teammate asks to change, tune, or fix the NewPush phone assistant or its tools in Vapi, or to change the newpush/virtual-support-assistant repo; every such change must be confirmed and logged in CHANGELOG.md and/or DECISIONS.md.
---

# Change the Vapi assistant and log it

The live NewPush phone assistant runs in Vapi. The repo `newpush/virtual-support-assistant` is the audit record (see its `AGENTS.md` and DEC-007, DEC-009, DEC-011). Vapi is the runtime source of truth, Git is the record. Until the official GitOps migration (PR #1) is merged, live changes go through the Vapi API, and the repo is updated afterwards.

Access: the bot secret `VAPI_TOKEN` is set in Shell. Call `https://api.vapi.ai` with `-H "Authorization: Bearer $VAPI_TOKEN"`. Never print, echo, or write the token anywhere. Assistant `NewPush Virtual Support Assistant` (look up its id with `GET /assistant`; it is also in the repo snapshots); tools `create_autotask_ticket`, `transfer_call_tool`, `end_call_tool`. A second assistant `Riley` exists in the org: never touch it unless asked by name.

## Rules
- Inspecting, explaining, or diagnosing never authorizes a live change.
- Never delete a Vapi resource, start an outbound call, change phone numbers, or move production traffic without explicit authorization from the person in this chat.
- One scoped change at a time.
- Every change made through this bot, in Vapi or in the repo, is logged in the repo. No unlogged changes. If logging fails, say so plainly and do not report the change as done.
- Never put secrets, call transcripts, caller names or numbers, or customer data in Git, chat summaries, or log entries.
- Preserve the repo invariants in `AGENTS.md`: exactly-once ticket creation keyed by call ID, explicit confirmation before warm transfer, Quick Tunnel classified as local/demo only.

## Steps for a Vapi change
1. Read the latest `DECISIONS.md` entries and `docs/vapi/current/CURRENT.md` so the change doesn't contradict an accepted decision. If it does, the change needs a new decision entry that supersedes the old one.
2. GET the live object (`/assistant/{id}` or `/tool/{id}`) and note its current version/`updatedAt`. Compare with `docs/vapi/current/`. If they differ unexpectedly (drift), stop and report it before changing anything.
3. Show the requester the exact change: the field(s), the old value, the new value (a short diff of the prompt text if the prompt changes), and the reason. Ask for an explicit yes. Only that person's yes in this chat counts.
4. Apply it with one PATCH. Then GET the object again and confirm the new state is actually live. Don't trust a 200 alone.
5. Log it in the repo (below). Then tell the requester what changed, the new live version, and the PR link.

## Logging (always, for Vapi and repo changes)
Repo work goes through a cloud agent that opens a pull request on `newpush/virtual-support-assistant`. Don't commit directly to `main`. Tell the cloud agent to:
- run `python scripts/sync_vapi_config.py --summary "<summary>"` if a `VAPI_PRIVATE_API_KEY` is available to it. Otherwise it writes the sanitized snapshot by hand, following the script's sanitizing rules;
- add a `CHANGELOG.md` entry under `## Unreleased` for every change (caller-visible behavior, fixes, regressions, operational or doc changes);
- add a new `DEC-0NN` entry to `DECISIONS.md` (next free number; Date, Status: Accepted, optional Supersedes; Context / Decision / Consequences) when the change is a consequential behavior, policy, routing, or architecture choice. Decisions are append-only: never edit or delete old entries, supersede them;
- name the requester (the person who asked through the bot) and the date in each entry, and reference the Vapi object and new version;
- run `python -m unittest discover -s tests -v` and check the diff for credentials and customer data before opening the PR.
When unsure whether something is a decision, log it in CHANGELOG and ask the requester whether it also needs a DEC entry.

## Repo-only changes
Same rules: show the plan, get a yes for anything beyond docs typos, open a PR through a cloud agent, and include the CHANGELOG (and DECISIONS when consequential) entry in the same PR.

## After PR #1 (GitOps) merges
Switch to: change the GitOps resource files in a PR, let review and the GitOps workflow apply them, and keep the same logging rules. Update this how-to when that happens.
