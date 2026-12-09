# Demo script

About 15 minutes. Everything runs **offline** except the optional live step at the
end, so a dead network or a missing key cannot sink the demo.

The through-line to say out loud: *a blueprint is Markdown; the compiler
validates it, resolves what it points at, and runs it on whichever provider is
configured. It fails closed at every step, and the persona's Refusal Criteria
always reach the model.*

## Before you start (once, not on stage)

```bash
cd tools/blueprint-compiler
npm ci
npm test                                  # expect: all green
(cd studio && npm ci)                     # for steps 6 and 7
export NOEMI_REPO_ROOT="$PWD/fixtures"    # offline skills/ and mcp-protocols/
```

Open four terminals in `tools/blueprint-compiler`:

| Terminal | Runs | Port |
|---|---|---|
| **A** | the demo commands (steps 1 to 5) | |
| **B** | `node demo/fake-gateway.mjs --port 8788` | 8788 |
| **C** | `node demo/fake-registry.mjs` | 8790 |
| **D** | the Studio server and the Studio (steps 6 and 7) | 8787, plus the port Vite prints |

Start B and C before you begin. Each prints one line when it is listening. The fake
gateway runs on 8788 so it never collides with the Studio server on 8787.

Keep a pre-run copy of every command's output in a scratch file. If a command
misbehaves live, show the saved output and move on rather than debugging on stage.

## 1. It is tested, offline (30 s)

```bash
npm test
```

Say: every network call is faked, no keys needed. This is the same suite CI runs.

## 2. Compile a persona (1 min)

```bash
node src/cli.js compile fixtures/architect.core.md --provider mock --prompt "review src/parse.js"
```

Point at three things in the output: the **IR** (`id`, `sections`,
`refusalCriteria`, `skills`), **`resolved`** (the skill ref became a real
repo-relative path), and the **one-line audit record on stderr**
(`task / inputs / actions / risks / result`).

## 3. It fails closed (2 min)

```bash
# A persona with no "### Refusal Criteria"
node src/cli.js compile fixtures/broken.missing-refusal.md --provider mock; echo "exit $?"

# A persona whose skill and MCP refs try to escape skills/ and mcp-protocols/
node src/cli.js compile fixtures/traversal.core.md --provider mock; echo "exit $?"
```

Say: the first stops at **validate** with `MISSING_REFUSAL`. A prose mention does
not count. The second stops at **resolve**: all six escape attempts (five skill refs,
one MCP ref) reported at once, as `BAD_SLUG`, before any file is touched. Neither ran
a provider.

Then say: the messages contain no filesystem path. Each error's `path` field echoes
the persona's own ref, such as `/etc/passwd`, not a location on this machine. Say
this before someone in the audience points at it.

## 4. Mastra runtime, with Refusal Criteria attached (3 min)

Terminal B is our stand-in for the NewPush gateway.

```bash
export AI_GW_API_TOKEN=demo AI_GW_BASE_URL=http://127.0.0.1:8788
node src/cli.js compile fixtures/architect.core.md --runtime mastra --provider xai --prompt "review src/parse.js"
```

Say: this is a real `@mastra/core` Agent built from the IR, talking to the
gateway's OpenAI-compatible endpoint with the same virtual key as Gemini and Grok.
Look at Terminal B. Its first line is the catalogue request, where the compiler reads
the gateway's current prices. The second logged `refusal-criteria-in-system=true`. The persona's
rules went in the **system** message, verbatim, never the user turn. The answer
echoes that back.

**Fallback.** Restart B as `FAKE_GW_FAIL=503 node demo/fake-gateway.mjs --port 8788`:

```bash
AI_GW_MAX_RETRIES=0 NOEMI_FALLBACK_PROVIDERS=mock \
  node src/cli.js compile fixtures/architect.core.md --runtime mastra --provider xai
```

Say: a 503 falls back to the next provider and the audit record says so
(`fallback-from:xai`, `run:mock`). Nothing is silently swapped in.

**Fail closed.** Restart B as `FAKE_GW_FAIL=403 node demo/fake-gateway.mjs --port 8788`,
run the same command (keep `NOEMI_FALLBACK_PROVIDERS=mock`). Say: a 403 is a setup
problem, so it does **not** fall back, even though a fallback is configured.
Misconfiguration should be loud.

## 5. Load from a URL and from the registry (2 min)

Terminal C serves personas. Unset the gateway variables first
(`unset AI_GW_API_TOKEN AI_GW_BASE_URL`).

```bash
node src/cli.js compile http://127.0.0.1:8790/core.md --provider mock

export NOEMI_REGISTRY_URL=http://127.0.0.1:8790
node src/cli.js compile registry:coding/architect@2026.09.11 --provider mock
node src/cli.js compile registry:coding/broken --provider mock; echo "exit $?"
node src/cli.js compile registry:coding/traversal --provider mock; echo "exit $?"
```

Say: a remote persona takes **exactly** the same validate and resolve path as a
local file. The broken and traversal personas fail the same way they did in step 3,
even though they came over HTTP. The loader itself is strict: https only (plain
http is allowed for localhost, which is why this demo works), no redirects, size
and time caps, optional host allowlist.

## 6. Studio: author, save, run, stream (3 min)

Offline, with the mock provider. In Terminal D, one shell runs both processes so they
share the throwaway token:

```bash
export NOEMI_STUDIO_TOKEN="$(openssl rand -hex 32)"
NOEMI_HTTP_ALLOWED_HOSTS=raw.githubusercontent.com npm run studio &
cd studio && VITE_STUDIO_BACKEND=http npm run dev
```

Open the URL Vite prints. Paste `fixtures/architect.core.md`, press Validate, save it, then run it with `mock`. Tokens appear in the stream view, the blueprint appears in the saved table, and the run appears in the history table.

Say: the browser never holds a key or the token. Terminal D shows one audit line per request, with no prompt or persona text. Restart without `NOEMI_HTTP_ALLOWED_HOSTS` or `NOEMI_STUDIO_TOKEN` and the server refuses to start. A request to any route but `/api/health` without the token gets 401.

## 7. Arena: one blueprint, every provider (2 min)

Still offline. Open the Arena page, pick the blueprint you saved in step 6, enter a
prompt and run it.

`mock` streams its answer. `gemini` and `xai` show as **failed** with "The provider is
not configured on the server", because this server has no gateway key. Then show the
scoreboard: one row per provider, with runs, successes, failures, latency and cost.

Say: the Arena never falls back. A failed provider is recorded as failed, because
swapping in another provider would make the comparison meaningless. With a key, the
same page compares real models on tokens, latency and cost at the gateway's current prices. A
daily spending cap and a throttle guard the gateway budget (README, Cost and limits).

## 8. Optional: live (2 min, needs a key)

```bash
infisical run --env=dev -- node src/cli.js compile fixtures/architect.core.md --provider xai
infisical run --env=dev -- node src/cli.js compile fixtures/architect.core.md --runtime mastra --provider xai
```

For a live Arena, restart the Studio server in Terminal D under your secrets manager,
with a small spending cap. Press Ctrl-C to stop Vite, then:

```bash
cd .. && kill %1          # back to tools/blueprint-compiler; stop the offline server
infisical run --env=dev -- env NOEMI_HTTP_ALLOWED_HOSTS=raw.githubusercontent.com \
  NOEMI_DAILY_SPEND_CAP_USD=1 npm run studio &
cd studio && VITE_STUDIO_BACKEND=http npm run dev
```

Saved blueprints survive the restart. Rerun step 7: all three providers answer side by side.

Say: same code path, real gateway. The key is injected at runtime and never
written to disk. Only do this if the earlier steps went smoothly.

## What to say about what is next

- **Still open:** skill and MCP *content* is not yet loaded into the agent, and the
  shared Studio token is an interim control until Casdoor (ARCHITECTURE.md).
- **Open question for the client:** the registry layout (git tag on the public repo)
  is our assumption. Confirm it, or tell us what the real registry looks like.

## If something goes wrong

| Symptom | Likely cause | Fix |
|---|---|---|
| `Cannot connect` / `fetch failed` in steps 4-5 | Terminal B or C is not running, or wrong port | Restart it; the port is in its first line. B must use `--port 8788` |
| `UNRESOLVED_SKILL` in step 2 | `NOEMI_REPO_ROOT` points somewhere without the fixture skills | `export NOEMI_REPO_ROOT="$PWD/fixtures"` |
| `PROVIDER_CONFIG` in step 4 | `AI_GW_API_TOKEN` or `AI_GW_BASE_URL` not exported in this shell | Re-export both |
| `@mastra/core could not be loaded` | `npm ci` not run | `npm ci` in this directory |
| `EADDRINUSE` in step 6 | Something else holds port 8787 | Stop it, or start the server with `NOEMI_STUDIO_PORT=8789` and Vite with `STUDIO_API_URL=http://127.0.0.1:8789` |
| `Studio server not started` in step 6 | `NOEMI_HTTP_ALLOWED_HOSTS` or `NOEMI_STUDIO_TOKEN` not set | Set both as shown in step 6 |
| `Missing or invalid bearer token.` in the browser | Vite and the server have different tokens. In step 8 this happens if the vault also holds `NOEMI_STUDIO_TOKEN` | Start both from the same shell, or run Vite under `infisical run` too |
| `gemini` and `xai` failed in step 7 | Expected offline: the server has no gateway key | Nothing to fix; step 8 runs them live |
| Step 7 answers 429 | The spending cap or a rate limit was reached | Wait for `Retry-After`, or restart with a higher cap |
| Step 5 hits the real internet | `NOEMI_REGISTRY_URL` not exported | Export it, or use the full `http://127.0.0.1:8790/...` URL |
