---
name: explain-the-current-assistant-setup
description: Use when a teammate asks how the phone assistant currently behaves, what it says in a situation, which settings or languages it uses, or why something was set up a certain way.
---

# Explain the current assistant setup

1. **Use the live source of truth.** GET the live NewPush assistant and its tools from Vapi (`$VAPI_TOKEN` plus a `User-Agent` header) for current behaviour. Use `README.md`, `docs/vapi/current/`, `DECISIONS.md` and `CHANGELOG.md` on main for the reasons and history. If live and repo disagree, say so and offer the "Check for Vapi drift" how-to.
2. **Answer the actual question** in plain words:
   - **What it says:** quote the exact firstMessage, prompt section or tool message, in both languages when relevant.
   - **How it decides:** language selection, intake, ticket, transfer, ending.
   - **Why:** cite the `DEC-xxx` entry.
   - **Current status:** live versions, whether ticket creation is real, dry-run or down, and where the bridge runs.
3. Keep it short unless they ask for a full walkthrough. Never reveal secrets, full phone numbers or caller data.
4. If they then want to change something, switch to the "Change the Vapi assistant and log it" how-to. If it's an idea that isn't ready, use the brainstorm-to-issue how-to.
