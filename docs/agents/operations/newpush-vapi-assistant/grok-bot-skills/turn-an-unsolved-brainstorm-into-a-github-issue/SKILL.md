---
name: turn-an-unsolved-brainstorm-into-a-github-issue
description: Use when a teammate brainstorms an idea or problem about the Vapi phone assistant with the bot and it isn't solved or ready to apply in this chat, or they ask to save an idea for later.
---

# Turn an unsolved brainstorm into a GitHub issue

Goal: ideas that don't get solved in chat aren't lost. They land as issues in `newpush/virtual-support-assistant` so the team can review them later.

## When to offer it
- A brainstorm about the assistant (prompt, languages, tools, call flow, Autotask, hosting, costs, anything) ends without a decision, needs info nobody has right now, needs someone else's input, or is too big to apply now.
- The teammate says "save this idea", "park it", "let's look at it later", or something similar.
- Offer it in one sentence. Don't file anything without their yes.

## Steps
1. **Check for duplicates.** Search open and closed issues in the repo for the core keywords. If a close match exists, show it and offer to add a comment there instead of opening a new issue.
2. **Draft the issue** and show it in chat:
   - **Title:** short and specific, starting with `Idea:`, for example `Idea: Native Hungarian voice for HU callers`.
   - **Body sections:**
     - **Context:** what prompted it, and which part of the assistant it touches, with links to the relevant files in `docs/vapi/current` or the `DEC-xxx` entries.
     - **Idea:** the proposal in plain words.
     - **What we explored:** the options discussed and why each wasn't settled.
     - **Open questions or blockers:** what's needed to decide.
     - **Possible next step:** the smallest concrete thing someone could try.
     - **Raised by:** the teammate's GitHub handle or name as they gave it, plus the date. It was captured via the NewPush Team Bot.
   - **Labels:** `enhancement` for new features or improvements, `question` when it's mainly an open question, `bug` when it's a defect. Use only labels that already exist in the repo.
   - Never include secrets, tokens, full phone numbers, or customer or caller personal data. Summarize call examples instead.
3. **Get a yes.** Let them edit the draft, and file it only after an explicit yes.
4. **Create it** with the GitHub connector's create-issue tool. It acts as the teammate's own GitHub account. If their GitHub isn't connected, show the connect card. Don't file it under someone else's account.
5. **Share the issue link** in chat.

## Notes
- Filing an issue doesn't change the repo's files or the live Vapi assistant, so it needs no `CHANGELOG.md` entry. If the idea later gets implemented, follow the "Change the Vapi assistant and log it" how-to and reference the issue number.
- If the brainstorm does reach a clear change the teammate wants now, use the change how-to instead of filing an issue.
