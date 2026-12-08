---
name: run-a-test-call-checklist
description: Use when a teammate wants to test the phone assistant after a change, or asks what to check on a test call.
---

# Run a test-call checklist

1. **Check the current state first.** Look up the live assistant version and what changed last (from `CHANGELOG.md`), and whether the bridge is up (`/health` on the configured server URL) and in dry-run mode. Tell the tester whether tickets will be real, dry-run, or failing.
2. **Give the tester this checklist**, adjusted to the latest change:
   - **English call:** say "English" at the greeting; it should confirm and stay in English. Give a name, company, issue and urgency, and expect exactly one ticket confirmation. Then ask for a human, check the transfer offer and hold message, and end the call; the goodbye should play once.
   - **Hungarian call:** say "magyarul"; it should confirm in Hungarian, use the formal "Ön" and keep tool and hold messages in Hungarian. Use English IT words such as VPN or server mid-sentence; it should stay in Hungarian.
   - **Unclear language:** stay silent or say "yes" at the greeting. It should re-ask patiently, up to 3 times, then continue in English.
   - **Edge cases:** interrupt the greeting, switch language mid-call, say a long company name, hang up abruptly (a fallback ticket is expected).
3. **Never place calls yourself.** No outbound calls; the tester dials the number.
4. **Review afterwards.** When the tester says they're done, fetch those calls (the "Review recent Vapi calls" how-to) and mark each checklist item pass or fail with evidence from the transcript.
5. **Wrap up.** Report the results. Fixes go through the "Change the Vapi assistant and log it" how-to; open questions go through the brainstorm-to-issue how-to. Optionally offer to add a short test-results bullet under the related `CHANGELOG.md` version through a PR.
