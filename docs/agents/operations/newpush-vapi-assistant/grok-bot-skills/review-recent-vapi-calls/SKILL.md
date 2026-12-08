---
name: review-recent-vapi-calls
description: Use when a teammate asks how recent calls went, wants call transcripts reviewed, or asks what the phone assistant is getting wrong.
---

# Review recent Vapi calls

1. **Scope.** Ask how many calls or what time range only if it isn't clear. Default to the last 20 calls.
2. **Fetch.** Call `GET https://api.vapi.ai/call?assistantId=<NewPush assistant id>&limit=<n>` with `Authorization: Bearer $VAPI_TOKEN` and a `User-Agent` header (Vapi rejects the default Python agent). Read each call's transcript, messages, tool calls, endedReason, duration and cost. Use the NewPush assistant only, never Riley.
3. **Check every call for:**
   - **Language selection:** did it ask clearly, re-ask when it was unclear, confirm the choice, and stay in the chosen language? Did any tool, hold or closing message play in the wrong language?
   - **Transcription:** misheard names, companies or terms; Hungarian accuracy.
   - **Intake:** were name, company, issue and urgency all collected?
   - **Ticket:** was `create_autotask_ticket` called exactly once, and did it succeed? Note dry-run results and errors.
   - **Transfer and ending:** a correct transfer offer, a clean end, no repeated closings, and odd endedReasons such as silence, errors or customer hang-ups.
   - **Latency or long silences**, if the timestamps show them.
4. **Report** in chat: a short summary with counts (calls, language split, tickets OK or failed, problems), then each problem with the call time in Budapest time and a short quote. Never paste full phone numbers or sensitive caller details; use the last 4 digits and first names at most.
5. **Suggest fixes.** For each recurring problem, propose a concrete change: a prompt line, a transcriber setting or a tool message. Apply one only through the "Change the Vapi assistant and log it" how-to, after an explicit yes. Offer to file unclear ones with the "Turn an unsolved brainstorm into a GitHub issue" how-to.
6. Reviewing changes nothing, so it needs no `CHANGELOG.md` entry.
