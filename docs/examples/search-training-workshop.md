# When Your Searches Train the Model: The New Google Search AI-Training Setting

**Project Noemi — Workshop Handout**
**For Noemi Week 3 — Discernment: Test the Safeguards (companion to the Doorman and 1Claw workshops)**
**Audience:** business leaders and practitioners · **Length:** 60 minutes

> The core Noemi point: a default is a decision someone else made for you. The cheapest place to govern AI training on your data is before the new setting inherits your old one.

**Attribution:** This handout was prepared jointly: the Project Noemi maintainer provided the idea and direction, Muse (Meta) researched the public sources and assembled the draft, and the maintainer reviewed, approved, and corrected it before publication.

## 1. Hook — 5 minutes: Who decided your searches can train a model?

Ask the room, by show of hands: who has checked whether their Google Search history is used to train generative AI models?

Then ask: who changed that setting themselves — and who is running on whatever it was set to years ago?

Most rooms find the same thing: nobody changed it, and nobody knows what it is. That is the whole workshop. On 12 January 2027 Google splits this choice out of Web & App Activity into its own setting, and the new setting inherits whatever the old one says. The decision most businesses never made is about to be made for them, by inheritance.

## 2. What is actually changing — 10 minutes

Built from Google's public Search Help documentation and Google's Workspace administrator notice of 10 December 2026 (see Sources). No other figures, dates, or claims are used.

- **From 12 January 2027**, history and personalization for **Search services** separate from Web & App Activity. Search services are Google Search, Google Maps Platform, Google Shopping, Google Hotels, Google Flights, Google Translate, and Google News.
- A new setting appears: **Search services generative AI model training**. Users see it in their Google Accounts from 12 January 2027.
- **The default is inherited, not chosen.** The new setting reflects the organisation's most recent Web & App Activity and Search Personalization choices. If those are on, the new setting stays on; if they are off, it is off.
- **After the split, the settings stop moving together.** Changing one will no longer affect the other.
- **Auto-delete carries over.** Prior auto-delete choices from Web & App Activity carry over to Search Services History.
- **New users start off.** New users added to the organisation will have Search services generative AI model training disabled by default, but may enable it in their account settings.

**The sentence to leave on the board:** *On 12 January, your old setting becomes your new policy — unless someone reviews it first.*

## 3. The hard problem: inherited defaults — 10 minutes

Ask the room why an inherited default is riskier than a bad setting: a bad setting can be argued with. An inherited one is never examined, because nobody remembers choosing it.

Walk through the three ways this bites a small business:

- **The setting was set for a different question.** Web & App Activity was a convenience choice — better search results, saved history. Generative AI model training is a different question: does our staff's search behaviour help train someone else's model? The old answer does not answer the new question.
- **The split hides the change.** After 12 January, turning Web & App Activity off no longer turns the training setting off. A team that "already fixed this" by switching off Web & App Activity can be wrong from January onwards without anything looking different.
- **Individual control is itself a policy.** Letting each user decide sounds neutral, but it means the business has no single answer to the question a client, a regulator, or a staff member will eventually ask: *does our data train models?*

**The question to leave on the board:** *If a client asked tomorrow whether your team's searches train AI models, could you answer — and could you prove it?*

## 4. How the admin control works — 15 minutes

Admin control for the new setting is available **on or before 14 December 2026**, and Google recommends administrators review and configure it **by 12 January 2027**. The path, from Google's notice:

Google Admin console → **Additional Services → Search & Assistant → Search services generative AI model training**

Two positions, each with a real cost:

1. **OFF, enforced organisation-wide.** The admin chooses OFF and restricts account holders from modifying it. Cost: every user loses the choice, including anyone who would have wanted training on. Benefit: one answer, provable, for the whole organisation.
2. **ON, allowing individual user control.** The admin sets it ON and each user decides for themselves. Cost: the organisation has no single answer, and the inherited default decides for anyone who never looks. Benefit: no one is overruled, and users who understand the trade-off keep control.

**Contrast to teach:** this is the same shape as the 1Claw lesson, at policy level. 1Claw says a secret should never reach the model by accident; this setting says your team's search behaviour should never reach model training by inheritance. In both cases the fix is the same: make the flow explicit, and put a human decision where a default used to sit.

**What this handout does not claim:** it does not state any organisation's current Web & App Activity or Search Personalization setting. That is the first thing the facilitator checks live (section 5) — the workshop is built around finding out, not assuming.

**Three limits worth teaching explicitly** (from Google's public Search Help page):

- **Turning training off is forward-looking.** Activity already selected for training stays in Google's training datasets, disconnected from the account, for up to 4 years. The setting governs future activity; it is not a recall button.
- **Media review is a separate choice.** "Allow review of saved media" (human review of saved media to help train models) is its own checkbox, distinct from "Allow model training with your Search Services History." A complete policy states a position on both.
- **Some accounts differ.** Google states it does not use Search Services History from education-issued accounts to train generative AI models, and that on work accounts the administrator may disable training. Do not assume one rule covers every account type in the room.

## 5. Live demo script — 20 minutes

No real user data, no real search history, and no changes made without the room's agreement. The demo is an audit, not a reconfiguration.

1. **Find the current state (5 minutes).** In the Admin console, open Additional Services → Search & Assistant and read the current Web & App Activity and Search Personalization values out loud. Write them on the board. This is the value the new setting will inherit on 12 January.
2. **Trace the inheritance (5 minutes).** On a test account, walk through what changes on 12 January: the new Search services generative AI model training setting appears, set to the value from step 1. Show that changing Web & App Activity afterwards no longer moves it.
3. **Decide OFF vs. ON as a room (5 minutes).** Split the room: one side argues for enforced OFF, the other for individual control. Each side must name one client, one staff member, and one regulator-style question their position answers better — and one it answers worse.
4. **Write the decision down (5 minutes).** Draft the one-paragraph policy the business will publish internally: the setting chosen, the date it was set, who set it, and when it is reviewed next. A decision that is not written down is a default with extra steps.

Facilitator notes:

- If the Admin console does not yet show the new control, say so — Google's notice says it is available on or before 14 December 2026. Do not improvise a path; use the notice's path and check again after that date.
- Do not change a live organisation's setting during the workshop. The demo finds the current state and drafts the decision; the change itself is a separate, approved action.
- Pair this with the Doorman and 1Claw workshops: Doorman watches the agent in action, 1Claw keeps secrets out of the model, and this session keeps the team's everyday search behaviour out of model training unless someone explicitly chooses otherwise.

## 6. Connect to Doorman and 1Claw — 5 minutes

The three workshops are one perimeter, in three places:

- **1Claw protects secrets at rest and in transit** — vault, short-lived tokens, nothing in context or logs, proxy in front of the model.
- **Doorman protects the agent in action** — watching what it reads and is about to run, and stopping it before it leaks or follows an injection.
- **This workshop protects the organisation's everyday data at the policy layer** — the search behaviour of real staff, governed by an explicit setting instead of an inherited default.

A business that installs only the technical safeguards still has a policy gap: its agents are guarded, but its people's searches are training models on a setting nobody chose.

## 7. Noemi mapping — take-home

- **AI TRiSM:** Trust, Risk and Security Management — this is the third concrete example to point to, next to Doorman and 1Claw, and the first one that is pure governance: no code, no model, just a setting, a date, and a decision.
- **Week 3 Discernment:** run the section 5 audit as the red-team exercise. The team that can state its inherited value, its chosen value, and the date of the decision has done the work.
- **Guardian Layer:** governance as code includes governance as a written, dated decision. A setting enforced in the Admin console is the Guardian Layer's policy half; the written paragraph from step 4 is its audit trail.
- **Phase 0 Security Baseline:** add "model-training settings reviewed" to the baseline checklist, next to "secrets in a vault" and "agent watched by a guardian."

**One Monday action:** on 14 December 2026, when the admin control becomes available, open the Admin console, read the current Web & App Activity and Search Personalization values, and write down what the new setting will inherit on 12 January 2027. That one paragraph is the whole workshop's output — and the decision that follows it is the organisation's, not Google's.

---

## Sources

- Google Search Help, "Manage how your Search Services History is used to train Google generative AI models": https://support.google.com/websearch/answer/18989250 — the public source for the setting's scope, the separate media-review checkbox, the education/work-account differences, and the up-to-4-years retention of data already selected for training.
- Google Workspace Team, administrator notice, "[Action Advised] Update privacy setting for Google Search services before Jan 12, 2027", 10 December 2026 — the source for the 12 January 2027 split date, the inheritance behaviour, the on-or-before 14 December 2026 admin-control availability, and the Admin console path. No figure was invented.
