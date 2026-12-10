# Blueprint Compiler

Turns a NoéMI Markdown persona into a Blueprint IR and runs it on a configured
model provider (`mock`, `gemini`, and `xai` for Grok), either directly or as a
Mastra agent (`--runtime mastra`), falling back to the next provider when one is
unavailable. The persona can come from a local file, an http(s) URL, or the
versioned registry. NoéMI Studio (`studio/`) puts a browser on top: author, save
and run blueprints, and compare providers side by side in the Arena.

This is not the fleet spec library. Specs live in `agents/`, `skills/`, and
`mcp-protocols/`. This package *reads* them.

## Quick start (offline)

```bash
cd tools/blueprint-compiler
npm ci          # installs @mastra/core, which the test suite exercises
npm test        # offline: every network call is faked
node src/cli.js compile fixtures/architect.core.md --provider mock --prompt "hello"
```

`compile` takes a file path, an `https://` URL, or `registry:domain/name[@version]`
(see [Loaders](#loaders)). [DEMO.md](DEMO.md) is a runnable, fully offline walkthrough.

## Live providers

All live providers go through NewPush's generative AI gateway: `gemini` uses
the Google-native surface (`/google/v1beta/models/{model}:generateContent`), while
`xai` uses the OpenAI-compatible surface (`/v1/chat/completions`), and so does the
Mastra runtime for every provider.
One gateway virtual key authenticates all of them as `Authorization: Bearer`. It is not a Google or
xAI credential; never send it to those providers directly.

Keys are injected at runtime and never written to disk. Do not add a `.env` file.

```bash
infisical run --env=dev -- node src/cli.js compile fixtures/architect.core.md --provider gemini
infisical run --env=dev -- node src/cli.js compile fixtures/architect.core.md --provider xai
infisical run --env=dev -- node src/cli.js compile fixtures/architect.core.md --runtime mastra --provider xai
op run --env-file=.env.template -- node src/cli.js compile fixtures/architect.core.md
```

| Variable | Purpose | Default |
|---|---|---|
| `NOEMI_PREFERRED_PROVIDER` | Provider used when `--provider` is omitted | `mock` |
| `NOEMI_FALLBACK_PROVIDERS` | Comma-separated, tried in order after the preferred one fails | none |
| `NOEMI_RUNTIME` | How the chosen provider's model is called: `direct` or `mastra` (see [Runtimes](#runtimes)). `--runtime` overrides it | `direct` |
| `AI_GW_API_TOKEN` | NewPush gateway virtual key, under the name the vault holds it. `AI_GW_API_KEY` is accepted as an alias; when both are set, `AI_GW_API_TOKEN` wins. Required for `gemini` and `xai` | none |
| `AI_GW_BASE_URL` | Gateway origin (override for forks or staging) | `https://ai-gw.newpush.com` |
| `AI_GW_MAX_RETRIES` | Retries per provider on 429 / 5xx / network failure, before falling back | `3` |
| `AI_GW_RETRY_BASE_MS` | First backoff delay; doubles each retry (capped at 8s, plus jitter) | `1000` |
| `GEMINI_MODEL` | Pins a Gemini model, Google-native id (a `google/` prefix is stripped). A retired id is refused. Unset or `auto` picks one, see below | discovered |
| `GEMINI_TIMEOUT_MS` | Per-request timeout | `30000` |
| `XAI_MODEL` | Grok model (`xai/` is added if missing) | `xai/grok-4.6` |
| `XAI_TIMEOUT_MS` | Per-request timeout | `30000` |

Loader, resolution, Studio and cost settings are listed in their own sections below.

**Which Gemini model.** Unless `GEMINI_MODEL` pins one, each live run asks the gateway
which models it serves (`GET /model_group/info`) and takes the newest stable Gemini
Flash, skipping previews, aliases such as `gemini-flash-latest`, and retired models. The
choice is made by the repository's shared policy, `scripts/resolve-gemini-model.js`, so
a retirement recorded there applies here too. The model that answered is in the run's
`model` field. If the gateway can't be reached, Gemini fails like any other provider
and the fallback chain takes over; if it serves no Flash model, the run fails with
`PROVIDER_CONFIG` and asks for a pin.

A 401 from the gateway means the virtual key is missing or invalid; a 403 means
the model is not allowed on the key or its budget / rate limit is spent. Both
fail closed. Ask your NewPush contact about keys, models, and limits.

Provider names for `--provider`, `NOEMI_PREFERRED_PROVIDER` and
`NOEMI_FALLBACK_PROVIDERS` are `mock`, `gemini` and `xai`. `mastra` is a runtime, not a provider name, and is
rejected as one (`PROVIDER`); see [Runtimes](#runtimes). `xai` is the
provider name used in `docs/model-routing.json`; `grok` is not an alias. (That
file calls Google's provider `google`; this package's name for it is `gemini`.)

All live providers send the same system prompt (`src/providers/prompt.js`): Gemini as
`systemInstruction`, xAI and the Mastra runtime as the `system` message. It carries
the persona's whole Role, its Rules & Constraints and Boundaries with every `###`
subsection, and last the Refusal Criteria, copied verbatim. HTML rule tags are left
out. The user prompt is never mixed into it.

### Failure handling

This is the one place these rules are written down; the runtimes, Studio and the
Arena all follow them (the Arena never falls back, see [Arena](#arena)). In order:

1. **Up front, before any provider runs.** Every name in `[preferred, ...fallbacks]`
   must be a known provider (`PROVIDER`), and every live provider in that chain
   must have valid gateway config (under `--runtime mastra` this includes the model id): key set, `AI_GW_BASE_URL` an https URL (http
   only for localhost), timeouts and retry settings whole numbers
   (`PROVIDER_CONFIG`). A typo in a fallback does not wait for the preferred
   provider to fail. Repeated names run once.
2. **Retry on the same provider.** 429, 5xx, and network failures retry with
   exponential backoff (`withGatewayRetry` in `src/providers/gateway.js`). Timeouts are not retried.
3. **Fall back.** Once retries are spent, or on a timeout, the next provider runs.
4. **Fail closed.** A missing key, any other 4xx, config errors, and `PROVIDER_EMPTY` (a blocked prompt, a
   safety/recitation/content filter stop, or an empty answer) never fall back.
   Misconfiguration should be loud, not hidden by another provider.

`run.provider` names the provider that actually answered, and the stderr audit
record's `risks` lists what failed first.

## Runtimes

Provider and runtime are two separate choices. The **provider** (`mock`, `gemini`,
`xai`) decides which model answers. The **runtime** decides how that model is called:

- `direct` (default): the hand-rolled gateway call in `src/providers/`.
- `mastra`: the same model, run as a real `@mastra/core` agent built from the IR
  (`src/runtime/mastra.js`) against the gateway's OpenAI-compatible surface with the
  same gateway key.

Select it with `--runtime mastra` or `NOEMI_RUNTIME=mastra`. Provider selection and
fallback work exactly as before, so "Mastra on Gemini, falling back to xAI" is:

```bash
NOEMI_FALLBACK_PROVIDERS=xai,mock \
  node src/cli.js compile fixtures/architect.core.md --runtime mastra --provider gemini
```

Mastra takes its model and timeout from the provider's own settings (`XAI_MODEL`,
`GEMINI_MODEL`, `XAI_TIMEOUT_MS`, `GEMINI_TIMEOUT_MS`), so each model is configured
once. There is no Mastra-specific model setting. `mock` has no model and always runs
direct, even with `--runtime mastra`.

The persona's Refusal Criteria are the agent's instructions, copied verbatim; the
runtime refuses to build an agent for an IR that has none (`MISSING_REFUSAL`).

The runtime adds no failure rules of its own: [Failure handling](#failure-handling)
applies unchanged, including the retry settings. Mastra reports failures differently
from the hand-rolled providers (it can resolve successfully with empty text or
`finishReason: "aborted"`), so the runtime translates them; ARCHITECTURE.md ("Mastra
runtime") has the spike findings.

Successful runs report both layers: `run.provider` is the model provider and
`run.runtime` is `direct` or `mastra`. The audit record's `actions` read
`run:<provider>+mastra` for a Mastra run.

`@mastra/core` is a dependency of this package only, pinned exactly, and is
imported lazily, so direct runs never load it. It must never be added to the
repository root `package.json`.

The runtime does not read skill or MCP *content*; `resolved` proves the files
exist and the persona's `Skills:` line names them. Loading content was not part of
Sprints 1–5 and is not scheduled. Whatever adds it must re-check containment at
read time (ARCHITECTURE.md, Resolution).

## Loaders

A persona can come from three places. All three end in the same `compileSource`,
so a remote persona is validated and resolved exactly like a local file.

| Source | CLI | API | Source ref |
|---|---|---|---|
| File | `compile fixtures/architect.core.md` | `compileFile(path)` | `{ kind: "file", ref }` |
| URL | `compile https://host/path/core.md` | `compileUrl(url)` | `{ kind: "http", ref }` |
| Registry | `compile registry:coding/architect@2026.09.11` | `compileRegistry(ref)` | `{ kind: "registry", ref, version }` |

The HTTP loader fails closed: https only (plain http for localhost), no
credentials / query / fragment in the URL, redirects are **not** followed, an
optional host allowlist, a timeout and a size cap, and HTML responses are
rejected. Failures return `stage: "load"` with code `LOAD` (or `LOAD_CONFIG` for a
bad `NOEMI_LOADER_*` value).

The registry maps `domain/name[@version]` to
`{NOEMI_REGISTRY_URL}/{version}/agents/{domain}/{name}/core.md`. Refs and versions
are matched against strict patterns before a URL is built. **The layout is our
assumption** (the public repo addressed by release tag); it lives in one function,
`registryUrl()`, so changing it is a one-line edit.

| Variable | Purpose | Default |
|---|---|---|
| `NOEMI_HTTP_ALLOWED_HOSTS` | Comma-separated host allowlist for http(s) and registry personas. Empty means any https host. The Studio server requires it | none |
| `NOEMI_LOADER_TIMEOUT_MS` | Timeout for fetching a remote persona | `10000` |
| `NOEMI_LOADER_MAX_BYTES` | Size cap for a remote persona (and for Markdown pasted into Studio) | `262144` |
| `NOEMI_REGISTRY_URL` | Registry base URL | `https://raw.githubusercontent.com/project-noemi/agents` |
| `NOEMI_REGISTRY_VERSION` | Version used when a registry ref has no `@version` | `main` |

## Skill and MCP resolution

After validation, every `**Skill:**` and `**MCP:**` ref must point at a real file,
or the compile fails closed at `stage: "resolve"` before any provider runs. All
bad refs are reported together.

- `category/name` (or `skills/category/name.md`) maps to `skills/{category}/{name}.md`.
- An MCP id maps to `mcp-protocols/{id}.md`, then `.json`. An explicit `.md` or `.json` in the ref is honored.
- Refs that land on the same file are listed once. Where the filesystem reports the on-disk case (Windows), a name that matches only by case does not count.
- The success payload carries `resolved` beside `ir`, with repo-relative paths.
- `NOEMI_REPO_ROOT` sets the root that `skills/` and `mcp-protocols/` resolve against
  (default: this clone's root). Use an absolute path; a relative one resolves against
  the current directory. It is not a secret.

| Code | Meaning |
|---|---|
| `BAD_SLUG` | Not a lowercase-hyphen `category/name` (skills) or `id` (MCP). Blocks `..`, `\`, absolute paths |
| `UNRESOLVED_SKILL` / `UNRESOLVED_MCP` | Well-formed, but no file there |
| `PATH_ESCAPE` | The file leads outside `skills/` or `mcp-protocols/`, or that folder leads outside the repo root |
| `RESOLVE_ROOT` | The configured repo root does not exist |
| `RESOLVE_FS` | Any other filesystem error; the message carries only the error code |

Error messages never contain a filesystem path. Each error's `path` field holds the
persona's own ref (for example `../../../etc/passwd`), not a location on disk.
`skills-dist/` is not consulted yet (see ARCHITECTURE.md).

## Studio server

`src/server.js` connects NoéMI Studio (`studio/`) to the compiler. It is
`node:http` with no dependencies, and it follows the contract in
`studio/src/api/types.ts`.

```bash
# Offline. The token is a throwaway that lives only in this shell, which runs
# both processes so they share it.
export NOEMI_STUDIO_TOKEN="$(openssl rand -hex 32)"
NOEMI_HTTP_ALLOWED_HOSTS=raw.githubusercontent.com npm run studio &
cd studio && npm ci && VITE_STUDIO_BACKEND=http npm run dev

# Live providers: run each command under your secrets manager instead, with the
# token stored there too.
# infisical run --env=dev -- env NOEMI_HTTP_ALLOWED_HOSTS=raw.githubusercontent.com npm run studio
```

| Route | Body | Response |
|---|---|---|
| `GET /api/health` | | `{ ok: true }` |
| `GET /api/providers` | | `{ providers, runtimes }`, names only |
| `POST /api/validate` | `{ input }` | `{ ok, ir, resolved }` or `{ ok: false, stage, errors }`; no provider runs |
| `POST /api/run` | `{ input, prompt?, provider?, runtime?, blueprintId? }` | `text/event-stream`: `start`, `token`, `done`, or one `error` |
| `GET /api/runs[?limit=N]` | | Run history, newest first (1 to 500, default 100) |
| `GET /api/blueprints` | | Saved blueprints: `[{ id, name, updatedAt }]` |
| `POST /api/blueprints` | `{ name, markdown }` | 201 with the saved blueprint |
| `GET /api/blueprints/:id` | | `{ id, name, markdown, createdAt, updatedAt }` |
| `PUT /api/blueprints/:id` | `{ name, markdown }` | The updated blueprint |
| `PATCH /api/blueprints/:id` | `{ name }` | Rename; the Markdown is kept |
| `DELETE /api/blueprints/:id` | | 204 |
| `POST /api/arena` | `{ blueprintId, prompt }` | `text/event-stream`, see [Arena](#arena) |
| `GET /api/arena/runs[?limit=N]` | | Arena history, newest first |
| `GET /api/arena/scoreboard` | | One row per provider, totalled over the saved Arena runs |

`input` is `{ kind: "text", markdown }`, `{ kind: "url", url }` or
`{ kind: "registry", ref }`. There is no file kind. `blueprintId` is optional: a
saved blueprint's id, so the history row can show its current name.

Output arrives as `token` events as the provider produces it. A provider can fail
over to the next one only until its first token: after that the run ends with
`error`, because a second provider's text would be appended to a partial answer.

- **Allowlist first.** The server refuses to start unless `NOEMI_HTTP_ALLOWED_HOSTS`
  lists at least one host. The registry's host must be on it too.
- **Token.** The server refuses to start without `NOEMI_STUDIO_TOKEN` (at least 32
  printable characters, no spaces). Every route but `/api/health` returns 401 without
  `Authorization: Bearer <token>`. The Vite proxy adds the header on the server side,
  so the browser never holds the token. This is a shared token, not user login;
  Casdoor is still the long-term answer (AGENTS.md, Management API Security). Outside
  a throwaway demo, store it in Infisical or 1Password and inject it like any other
  secret; never write it to a file.
- **Keys stay here.** The gateway key is read only by this process. No response
  carries it, and unexpected errors return a fixed message instead of the exception.
- **Audit.** Each request writes one JSON record to stderr. Pasted text is logged
  by size, URLs by host and registry refs by their vetted name. The record never
  holds the prompt, persona text, output, client address or headers, and it lists
  error codes rather than messages.
- Bodies must be `application/json` and fit under the size cap. The `Host` header
  must be loopback, the bound host or the CORS origin's host, which blocks DNS rebinding.
- **Storage.** Saved blueprints and run history live in one folder
  (`NOEMI_STUDIO_DATA_DIR`). Each blueprint is `<id>.json`, where the id is 24
  server-made hex characters. The display name is stored inside the file and never
  used as a file name, so a name like `../../x` is only text. Any other id is a 404
  before a file is touched. Links in the folder are ignored, and writes are atomic.
- **Run history.** `/api/run` adds one row to `runs.jsonl`: provider, runtime, model,
  duration, tokens, cost, outcome (`ok`, `fallback`, `error`) and error codes. It never
  stores the prompt, persona text, output or error messages. History is best
  effort: an unwritable folder does not fail a run. `data/` is plain local files, so
  back it up or point `NOEMI_STUDIO_DATA_DIR` somewhere that is.
- **Limits.** Request rate limits, a run throttle and a daily spending cap guard the
  server and the gateway budget; see [Cost and limits](#cost-and-limits).

| Variable | Purpose | Default |
|---|---|---|
| `NOEMI_STUDIO_TOKEN` | **Secret.** Shared bearer token for every route except `GET /api/health`. Required; generate with e.g. `openssl rand -base64 32` | none (required) |
| `NOEMI_STUDIO_HOST` | Address the server binds to | `127.0.0.1` |
| `NOEMI_STUDIO_PORT` | Server port (the Studio dev proxy expects `8787`; point it elsewhere with `STUDIO_API_URL`) | `8787` |
| `NOEMI_STUDIO_ORIGIN` | Single CORS origin allowed to call the server. Unset means same-origin only (the Vite proxy) | none |
| `NOEMI_STUDIO_MAX_BODY_BYTES` | Request body cap | `524288` |
| `NOEMI_STUDIO_DATA_DIR` | The one folder for saved blueprints, run history, Arena runs and the spend ledger. Created on first use, git-ignored | `data/` in this package |
| `NOEMI_STUDIO_MAX_BLUEPRINTS` | Most blueprints that can be saved | `200` |
| `NOEMI_STUDIO_MAX_RUNS` | Run-history rows kept, oldest dropped first | `500` |
| `NOEMI_STUDIO_MAX_ARENA_RUNS` | Arena runs kept in `arena.jsonl`, oldest dropped first; the scoreboard totals these | `500` |

## Arena

The Arena runs one saved blueprint and one prompt on every provider (`mock`,
`gemini`, `xai`) at the same time and shows the answers side by side, with tokens,
latency and cost for each. It is the Studio's Arena page, backed by
`POST /api/arena` (`src/arena.js`).

To use it, start the Studio server and the Studio as in [Studio server](#studio-server),
save a blueprint on the Studio page, then open the Arena page, pick the blueprint,
enter a prompt and run it. For live answers, start the server under
`infisical run` / `op run` so it has `AI_GW_API_TOKEN`.

- **No fallback.** A provider that fails is recorded as failed, with error codes and a
  fixed message, and the others carry on. Replacing it with another provider would
  defeat the comparison. Offline, `gemini` and `xai` show as failed because they have
  no key; that is the expected result.
- **Saved blueprints only.** The Markdown comes from the saved blueprint, never from
  the request.
- **History and scoreboard.** Each finished Arena run adds one line to `arena.jsonl`
  in the data folder (provider, model, latency, tokens, cost, error codes; never the
  prompt or any text). `GET /api/arena/runs[?limit=N]` lists them, newest first, and
  `GET /api/arena/scoreboard` returns one row per provider totalled over the runs
  still kept (`NOEMI_STUDIO_MAX_ARENA_RUNS`).

The event stream and the scoreboard row shape are in
[studio/README.md](studio/README.md#arena-routes).

## Cost and limits

**Cost.** Every answer's `usage.costUsd` is worked out from a price table: USD per
million tokens, keyed by model id (a `vendor/` prefix is ignored). The prices come from
the gateway: before a live run the compiler reads what it charges for each model, in
the same catalogue request that picks the Gemini model, so a price change reaches the
scoreboard and the spending cap without a code change. The gateway bills NewPush at
the same prices. The catalogue is cached for ten minutes per server.

Two other layers sit around the gateway's prices:

- `DEFAULT_PRICES` in `src/config.js` is the fallback when the gateway's prices can't
  be read. It lists the mock (free), `gemini-3.8-flash` and `grok-4.6`.
- `NOEMI_PRICE_TABLE` overrides both, for a deliberate local price.
- `NOEMI_PRICE_SOURCE=table` skips the gateway and uses only those two, for offline work.

Limits of the figures:

- Rates are one flat figure per model: no cached-input discount, no higher xAI rate
  above 200K-token prompts.
- A live model with no entry costs 0 on the scoreboard, and is refused while a
  spending cap is set.
- A run that fails after it has started streaming was still billed by the provider,
  which reports no usage on failure. The compiler estimates it at about 4 characters
  per token, counting the whole persona as input, and marks it `usage.estimated: true`.
  The estimate leans high on purpose. That cost goes into the spend ledger and the
  failed Arena row. A run that fails before any output is not charged.

**Daily spending cap.** Cost from `/api/run` and `/api/arena` is added to
`spend.json` in the data folder. Once today's total reaches `NOEMI_DAILY_SPEND_CAP_USD`,
both routes answer 429 until the day changes. The cap is checked before a run starts
and the cost added after it ends, so a run, or several at once, can end slightly over
it. A damaged `spend.json` makes these routes fail (500) rather than count as zero.

**Rate limits and throttle.** The server keeps three counters, all for the whole
server because Studio has one shared token and no per-user key. None stores client
data, and all three reset when the server restarts. Over any of them the answer is
429 with `Retry-After`.

- Every request except `/api/health` counts against `NOEMI_STUDIO_RATE_LIMIT` per
  fixed minute.
- `/api/run` and `/api/arena` also count against `NOEMI_STUDIO_RUN_RATE_LIMIT` per
  fixed minute, **and** against the throttle: `NOEMI_THROTTLE_MAX_REQUESTS` in any
  sliding `NOEMI_THROTTLE_WINDOW_MS`.

A run must pass both run counters. With the defaults (20 per minute against 30 per
60 seconds) the run rate limit always trips first, so the throttle only matters once
you give it a longer window, for example `NOEMI_THROTTLE_MAX_REQUESTS=200` with
`NOEMI_THROTTLE_WINDOW_MS=3600000` for an hourly ceiling.

| Variable | Purpose | Default |
|---|---|---|
| `NOEMI_PRICE_SOURCE` | `gateway` reads live prices from the gateway; `table` uses only the built-in table and `NOEMI_PRICE_TABLE` | `gateway` |
| `NOEMI_PRICE_TABLE` | JSON price overrides, applied over the gateway's prices, `{"<model id>":{"inputPerMTok":2,"outputPerMTok":6}}` | none |
| `NOEMI_DAILY_SPEND_CAP_USD` | Daily USD cap for `/api/run` and `/api/arena`. Unset means no cap | none |
| `NOEMI_SPEND_TIMEZONE` | IANA time zone (e.g. `America/Denver`) that decides when the spending day changes | `UTC` |
| `NOEMI_STUDIO_RATE_LIMIT` | Requests per fixed minute, all routes but `/api/health` | `120` |
| `NOEMI_STUDIO_RUN_RATE_LIMIT` | Runs and Arena runs per fixed minute | `20` |
| `NOEMI_THROTTLE_MAX_REQUESTS` | Runs and Arena runs per sliding window; `0` turns the throttle off | `30` |
| `NOEMI_THROTTLE_WINDOW_MS` | Throttle window | `60000` |

## Testing without the network

Shared fakes live in `tests/helpers/fake-network.js`. Reuse them for new providers.

Tests that need a real Mastra agent talk to a loopback fake gateway
(`tests/helpers/fake-gateway.js`) instead of stubbing `fetch`, because Mastra does
its own I/O. Loopback never leaves the machine. `spikes/mastra-gateway.mjs`
reproduces the Sprint 3 spike on its own.

Tests pass `repoRoot: fixtures/`, so they do not depend on `NOEMI_REPO_ROOT` or on
this clone's real `skills/`. The CLI tests clear the variable and cover the default root.

## Status

| Sprint | State |
|---|---|
| 1 | Parse, validate, mock provider |
| 2 | Config-driven selection, Gemini + xAI (Grok), fallback |
| 3 | Skill/MCP resolution, Mastra runtime (`--runtime mastra`), HTTP + registry loaders |
| 4 | Studio: author, save, run, stream |
| 5 | Arena, run history, cost, spending cap and throttle |

## Why it lives here

`tools/` already hosts runnable Node packages (`executive-assistant/`, `roi/`) next to the spec library. This package follows that convention with its own `package.json`, so root `npm run validate` stays a spec-only gate.

## Related documents

- [REQUIREMENTS.md](REQUIREMENTS.md): Field Session requirements (proposal intent + 1 Sep 2026 amendments)
- [ARCHITECTURE.md](ARCHITECTURE.md): pipeline, IR and design decisions
- [DEMO.md](DEMO.md): offline demo script
- [studio/README.md](studio/README.md): the Studio front end and the Arena event stream
- [AGENTS.md](AGENTS.md): secrets, loop, and package contract
- [GIT-WORKFLOW.md](GIT-WORKFLOW.md): branch map, staying up to date, and opening PRs
