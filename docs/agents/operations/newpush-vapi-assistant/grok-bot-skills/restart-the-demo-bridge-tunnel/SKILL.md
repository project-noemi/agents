---
name: restart-the-demo-bridge-tunnel
description: Use when a teammate says ticket creation is down, the demo tunnel expired, or asks to bring the Vapi Autotask bridge back up.
---

# Restart the demo bridge tunnel

The bridge and its tunnel are **demo-only**. They run on the bot's computer in `/workspace/vsa-bridge` (see `DEMO_NOTES.md` there and the TODO in `docs/OPERATIONS.md`). Free tunnel sessions expire after about 60 minutes, and every restart produces a new URL.

1. **Check first.** Run `cd /workspace/vsa-bridge && .venv/bin/python heal.py`. Without `--apply` it only reports: local `/health`, public `/health`, the current tunnel URL, and the URL Vapi points at. If everything is healthy and matches, say so and stop.
2. **Confirm.** Restarting changes the live server URL on the assistant and on `create_autotask_ticket`. Tell the teammate the old host and that the new host will be random, and get a yes. Warn them that a call in progress may lose its ticket request.
3. **Apply.** Run `heal.py --apply`. It restarts the bridge and/or tunnel, then PATCHes only those two `server.url` values. It sends the full server block, so the `X-Vapi-Secret` header is kept. Then it re-GETs to verify the header hash and that nothing else changed, and appends to `url-changes.log`. Never print the secret. The bridge stays in dry-run unless real Autotask credentials have been set up as bot secrets.
4. **Verify.** Public `/health` should be OK, and a request without the secret should get a 401. Optionally run a signed dry-run ticket test.
5. **Log it.** Use the "Change the Vapi assistant and log it" how-to: open a PR with a `CHANGELOG.md` entry for the new assistant and tool versions (server.url only), the new snapshots, and who asked.
6. **Report** the new versions, the host, when it will expire, and that tickets are in dry-run.

Notes
- Don't set up an automatic restart routine unless the owner explicitly asks for one again. The free tunnel works around the computer's network limits, and the owner chose manual restarts only.
- If the computer was restarted and `heal.py` or the `.venv` folder is missing, tell the owner instead of rebuilding from scratch.
