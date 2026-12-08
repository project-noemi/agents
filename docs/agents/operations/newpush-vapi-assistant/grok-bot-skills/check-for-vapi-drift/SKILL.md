---
name: check-for-vapi-drift
description: Use when a teammate asks whether live Vapi matches the repo, suspects someone changed the assistant in the dashboard, or before starting any change.
---

# Check for Vapi drift

1. **Fetch the live state.** GET the NewPush assistant and its 3 tools (`create_autotask_ticket`, `end_call_tool`, `transfer_call_tool`) from `https://api.vapi.ai` with `Authorization: Bearer $VAPI_TOKEN` and a `User-Agent` header. Never touch Riley.
2. **Fetch the repo state.** Read `docs/vapi/current/` (`assistant.json` and `tools/*.json`) and `VERSIONS.md` on main of `newpush/virtual-support-assistant` through the GitHub connector.
3. **Compare** field by field. Ignore redacted values (`${REDACTED}` headers and phone numbers cut to the last 4 digits), `updatedAt`-only noise, and fields the repo snapshot deliberately omits. Compare secrets only by hash, and never print them.
4. **Report.** Either "no drift" with the live versions, or a list of each difference with the field, the repo value, the live value and the live updatedAt in Budapest time.
5. **If there's drift:**
   - Someone changed Vapi outside the bot. Ask the teammate whether the live value is intended.
   - If it's intended, log it: open a PR through the "Change the Vapi assistant and log it" logging steps with updated snapshots and a `CHANGELOG.md` entry. Note "changed directly in Vapi, author unknown" unless someone claims it.
   - If it's not intended, offer the "Roll back the Vapi assistant" how-to.
6. A check alone changes nothing, so it needs no log entry.
