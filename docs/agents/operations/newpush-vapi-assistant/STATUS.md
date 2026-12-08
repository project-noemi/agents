# Handoff status — 2026-12-08

Snapshot of the NewPush Vapi phone assistant when this bot was exported. Check live Vapi and the source-of-truth repo before you rely on any of it.

## Live configuration

The live Vapi configuration matches [`newpush/virtual-support-assistant`](https://github.com/newpush/virtual-support-assistant) with no drift. Everything below was last changed on 2026-10-22 (around 12:21 Europe/Budapest).

| Object | Version | Notes |
|---|---|---|
| NewPush Virtual Support Assistant (main, EN/HU) | v54 | gpt-4.1, ElevenLabs voice, Soniox transcriber with Gladia fallback. Asks English or Hungarian first and hands Hungarian callers off. |
| NewPush Virtual Support Assistant (HU) | v4 | Hungarian handoff target; formal "Ön" register. |
| `create_autotask_ticket` | v26 | Calls the webhook bridge. |
| `lookup_autotask_ticket` | v14 | Calls the webhook bridge. |
| `transfer_call_tool` | v9 | Warm transfer to the test support contact, only after the caller confirms. |
| `end_call_tool` | v8 | Plays the goodbye in the caller's language. |
| `handoff_to_hungarian` | v1 | Main assistant → HU assistant. |
| Phone numbers | 2 active | One Twilio-imported, one Vapi-native. Both route to the main assistant. |

A public-safe copy of this configuration is in [`vapi-config/`](vapi-config/). It leaves out the prompts, IDs, numbers and the bridge URL; see [README.md](README.md#what-was-left-out-and-why).

## Ticket creation is down

- The webhook bridge ran from `/workspace/vsa-bridge` on the original bot's computer. That folder was lost when the computer was replaced around 2026-11-22.
- The free Pinggy tunnel URL that Vapi still points at is dead. A ticket create or lookup during a call fails, and the assistant falls back to offering a warm transfer.
- To fix it, the bridge has to be rebuilt and the new URL set on the assistants and both Autotask tools. That needs a decision from the owner, Viktor Jávor. Without #24, a rebuilt bridge would still sit behind a free tunnel that expires after about an hour.
- A caller reported on 2026-12-07 (around 17:06 Berlin time) that the NewPush line played an auto-attendant, offered a live agent, then went dead. Vapi logged no calls in that window, and the Vapi assistant has no auto-attendant menu, so the drop most likely happened before Vapi, at the Twilio or phone-system layer. That is a separate problem from the bridge outage.

## Open items in newpush/virtual-support-assistant

- [#24](https://github.com/newpush/virtual-support-assistant/issues/24): ticket creation fails whenever the free demo tunnel expires. The real fix is moving the bridge to a stable host.
- [#32](https://github.com/newpush/virtual-support-assistant/issues/32): backfill tickets for calls whose ticket create and end-of-call report never reached the bridge.
- [#26](https://github.com/newpush/virtual-support-assistant/issues/26): extend `sync_vapi_config.py` to the Hungarian assistant.
- [PR #1](https://github.com/newpush/virtual-support-assistant/pull/1): official Vapi GitOps integration. It has merge conflicts and no review since 2026-10-19. When it merges, the change skill switches to GitOps resource files.
