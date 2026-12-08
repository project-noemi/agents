# NewPush Vapi Assistant Teammate: Grok Bot migration bundle

This folder holds everything needed to recreate the Grok Bot **NewPush Virtual Support Assistant · Vapi phone assistant teammate** on another Grok Bot instance. The bot helps the NewPush team configure, tune, test and explain the NewPush Vapi phone assistant, and it logs every change it makes.

- Governed NoéMI persona: [`agents/operations/newpush-vapi-assistant.md`](../../../../agents/operations/newpush-vapi-assistant.md)
- Status at export time (2026-12-08): [`STATUS.md`](STATUS.md)
- Source of truth for the phone assistant itself: [`newpush/virtual-support-assistant`](https://github.com/newpush/virtual-support-assistant) (internal repository). The prompts, full Vapi snapshots, decisions (`DECISIONS.md`) and change log (`CHANGELOG.md`) live there. This bundle points to that repository on purpose and does not copy it.

## Contents

| Path | What it is |
|---|---|
| [`bot-profile.json`](bot-profile.json) | Bot name, title, description, owner, skills, connectors and secret names |
| [`memory-rules.md`](memory-rules.md) | The three team-memory rules, word for word |
| [`grok-bot-skills/`](grok-bot-skills/) | The bot's eight skills as Grok Bot `SKILL.md` files |
| [`vapi-config/`](vapi-config/) | Public-safe export of the live Vapi config from 2026-12-08: assistants, tools, phone numbers, credential name, squads (none) |
| [`STATUS.md`](STATUS.md) | Live versions, the ticketing outage, and open issues and PRs |

The `grok-bot-skills/` files are the bot's own skills in Grok Bot format. They are not governed NoéMI skills and do not belong in the top-level `skills/` directory. The persona file carries the governed contract: Refusal Criteria, Data Inventory and Audit Log.

## Recreate the bot

1. **Create the bot.** Set:
   - Name: `NewPush Virtual Support Assistant`
   - Title: `Vapi phone assistant teammate`
   - Description: the `description` in [`bot-profile.json`](bot-profile.json)
   - Owner: Viktor Jávor. Time zone: Europe/Budapest.
2. **Standing instructions.** Paste the persona's `Role`, `Mission`, `Rules & Constraints` (with Refusal Criteria) and `Boundaries` sections.
3. **Memory.** Add the three rules in [`memory-rules.md`](memory-rules.md) to the bot's team memory, word for word.
4. **Skills.** Create one skill for each folder in [`grok-bot-skills/`](grok-bot-skills/). Use the frontmatter `name` and `description`, and the body as the instructions. None of them have helper files.
   - `change-the-vapi-assistant-and-log-it`: confirmed, verified, logged live changes
   - `check-for-vapi-drift`: compare live Vapi with the repo snapshots
   - `explain-the-current-assistant-setup`: what the assistant says and why
   - `restart-the-demo-bridge-tunnel`: check and restart the demo bridge and tunnel
   - `review-recent-vapi-calls`: call-quality review
   - `roll-back-the-vapi-assistant`: restore an earlier assistant or tool version
   - `run-a-test-call-checklist`: test plan for a human tester, graded afterwards
   - `turn-an-unsolved-brainstorm-into-a-github-issue`: park ideas as `Idea:` issues
5. **Connectors.** Connect **GitHub** with read and write access (contents, pull requests, issues) to `newpush/virtual-support-assistant`. The bot reads `docs/vapi/current/`, `DECISIONS.md` and `CHANGELOG.md` on `main`, and opens logging PRs and issues there. Nothing else is required. Slack or other chat connectors are optional, for talking to the team.
6. **Secrets.** The owner adds these in the new bot's **Secrets** settings. Values never go in chat, memory, files or this repository.

   | Secret name | Used for |
   |---|---|
   | `VAPI_TOKEN` | Vapi private API key: every read and PATCH against `https://api.vapi.ai`, and `VAPI_PRIVATE_API_KEY` for `scripts/sync_vapi_config.py` |
   | `VAPI_WEBHOOK_SECRET` | The `X-Vapi-Secret` value the bridge checks on tool webhooks. It matches the Vapi custom credential `vsa-bridge webhook (X-Vapi-Secret)`. |
   | `AUTOTASK_INTEGRATION_CODE` | Autotask REST API integration code, used by the bridge |
   | `AUTOTASK_SECRET` | Autotask API user secret, used by the bridge |
   | `AUTOTASK_USERNAME` | Autotask API username, used by the bridge |

   Secret values cannot be copied out of the old bot. The owner has to supply them again, or rotate them and supply the new values.
7. **Verify.** Ask the new bot to run `check-for-vapi-drift`. The expected answer is "no drift" with main assistant v54 and HU assistant v4, unless someone has changed Vapi since 2026-12-08.

## The demo bridge

The Autotask webhook bridge (`/workspace/vsa-bridge`, with `heal.py` and a `.venv`) is not in this bundle. It was lost when the original bot's computer was replaced around 2026-11-22. The `restart-the-demo-bridge-tunnel` skill tells the bot to report a missing bridge to the owner rather than rebuild it alone. Rebuilding it and choosing a stable host ([#24](https://github.com/newpush/virtual-support-assistant/issues/24)) are the owner's decisions. See [`STATUS.md`](STATUS.md).

## What was left out and why

`project-noemi/agents` is a **public** repository, so the following were removed or replaced with placeholders. The internal `newpush/virtual-support-assistant` repository and live Vapi are where to get them.

- **Prompt text.** The system prompts of both assistants, plus the short LLM prompts for the call summary, structured data, transfer summary and idle hooks, are replaced with `<PROMPT_OMITTED: N chars>`. Caller-facing spoken lines are kept: first message, tool and hold messages, goodbyes. Tool descriptions and parameter schemas are kept too.
- **Vapi IDs.** Assistant, tool, org, credential and phone-number IDs, and the tool IDs on each assistant, are left out. So is the HU assistant ID embedded in the handoff tool (`<VAPI_ID_OMITTED>`). The one partial assistant ID in the change skill was replaced with a lookup instruction.
- **Phone numbers.** Every number, including the masked last four digits, is now `<E164_NUMBER_OMITTED>`. The Twilio account SID is left out.
- **Bridge URL and secrets.** `server.url` is `<BRIDGE_PUBLIC_URL>/vapi/tools`. Header values and the webhook secret are absent. Only the credential's name is kept.
- **Voice IDs.** The ElevenLabs `voiceId` values are left out.
- **Call data.** No transcripts, caller names, caller numbers or customer details are included.
