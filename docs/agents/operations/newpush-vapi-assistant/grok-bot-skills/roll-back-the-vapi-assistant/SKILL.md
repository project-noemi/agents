---
name: roll-back-the-vapi-assistant
description: Use when a teammate wants to undo a change to the Vapi phone assistant or a tool, or restore an earlier version after a bad change.
---

# Roll back the Vapi assistant

1. **Pick the target.** Ask which object (the assistant or one of the 3 tools) and which version to go back to, if it isn't clear. List the options from `docs/vapi/VERSIONS.md` and `CHANGELOG.md`. Snapshots live in `docs/vapi/history/` on main of `newpush/virtual-support-assistant`.
2. **Diff it.** GET the live object (with `$VAPI_TOKEN` and a `User-Agent` header) and compare it with the target snapshot. Show the teammate exactly which fields would change back, as old and new values.
3. **Handle redacted fields.** Snapshots hold redacted secrets and shortened phone numbers. Never write those placeholders back. Keep the live values for any redacted field, such as `server.headers` and transfer numbers, and don't roll back the server URL unless asked, since the bridge host may have moved.
4. **Get an explicit yes.**
5. **Apply.** Send one PATCH with only the changed fields. For tools, always include the full current `server` block, because a tool PATCH can wipe it. Re-GET and verify that every field matches the target and that the server and secret are intact (compare by hash).
6. **Log it.** Use the "Change the Vapi assistant and log it" steps: a PR with a `CHANGELOG.md` entry such as "Rolled back <field(s)> to vX", naming who asked and why, plus new snapshots. Add a `DECISIONS.md` note if it reverses a recorded decision.
7. Never roll back Riley, phone numbers or traffic settings.
