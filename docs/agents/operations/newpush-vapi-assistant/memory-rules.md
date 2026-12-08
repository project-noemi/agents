# Team memory rules (verbatim)

These three rules were stored in the original Grok Bot's team memory. Add them to the new bot's memory word for word.

1. Every change any teammate makes through this bot to Vapi or the newpush/virtual-support-assistant GitHub repo must be logged in that repo's CHANGELOG.md, and in DECISIONS.md when it's a consequential decision, naming who asked; follow the "Change the Vapi assistant and log it" how-to.
2. Every change to the Vapi assistant or bridge must also be fully reflected in the newpush/virtual-support-assistant repo docs, not just CHANGELOG/DECISIONS: README feature sections and live-state table, all diagrams, docs/*.md, AGENTS.md and the Vapi snapshots, updated in the same logging PR.
3. After any live Vapi change, write the repo's Vapi JSON snapshots by running `python scripts/sync_vapi_config.py` (with VAPI_PRIVATE_API_KEY set from VAPI_TOKEN) instead of hand-writing them, and keep non-derivable notes in the HAND_MAINTAINED block of docs/vapi/current/CURRENT.md (DEC-021).
