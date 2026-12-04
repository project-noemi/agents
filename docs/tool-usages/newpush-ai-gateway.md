# NewPush generative AI gateway

Call xAI Grok and Google Gemini through NewPush. You authenticate with a
**virtual key**. Provider credentials stay with NewPush. Do not send this key
to api.x.ai or to Google.

Client contract (September 2026): OpenAI-compatible `https://ai-gw.newpush.com/v1`
and Google-native `https://ai-gw.newpush.com/google`.

## Auth

Infisical secret **`AI_GW_API_TOKEN`** (guide name `AI_GW_API_KEY` is an alias).
Optional override **`AI_GW_BASE_URL`**. Unset, the coding-loop writer uses
`https://ai-gw.newpush.com/v1`.

```bash
infisical run --env=dev -- node -e 'process.stdout.write(process.env.AI_GW_API_TOKEN ? "gateway key present\n" : "missing\n")'
```

Do not paste the key into chat. Do not commit it.

Header: `Authorization: Bearer sk-...`

Every client in this repository also sends:

- `Accept: application/json`
- `User-Agent: noemi-reviewer/<package.json version> (+https://github.com/<owner>/<repo>)`

`<owner>/<repo>` is `GITHUB_REPOSITORY` when that value is a single-line
`owner/repo` slug, and `project-noemi/agents` otherwise. `scripts/gateway-http.js`
builds both headers for the OpenAI-compatible client (`scripts/model-chat.js`,
used by the reviewer, the writer, and the critic), for `GET /v1/models`, and
for the reviewer's raw `generateContent` POST. Node's `https.request` sends
neither header on its own. The gateway's OWASP ruleset stays active behind
Cloudflare and answers that shape with an HTML 403 (`Attention Required`).
Global `fetch` is a different path: it supplies its own User-Agent, which is
why `GET /v1/models` can succeed in the same run.

## OpenAI-compatible surface (Grok and Gemini)

| | |
|---|---|
| Base URL | `https://ai-gw.newpush.com/v1` |
| List models | `GET /models` |
| Chat | `POST /chat/completions` (streaming supported) |

`model` is always `provider/id`. Do not send a bare `grok-4.6` or
`gemini-flash-latest` on `/v1`. Do not send `vertex_ai/...`.

| Model | Use |
|---|---|
| `xai/grok-4.6` | Coding-loop Stage C fallback when the key's model list can't be read (the writer otherwise ranks `xai/*`) |
| `xai/grok-build-0.1` | Faster, cheaper coding loops |
| `xai/grok-4.3` | Longer context, lower price |
| `google/gemini-flash-latest` | Gemini Flash on the OpenAI surface (stable alias) |
| `google/gemini-3.1-pro-preview` | Stage B′ critic and fleet reviewer fallback when the key's model list offers no eligible Pro |

Override the writer pin with `XAI_CODE_MODEL`. Grok 4.6 spends thinking
tokens. The writer sets `max_completion_tokens` (default 65536, override
`XAI_MAX_TOKENS`) so that budget is the visible file JSON, not the thinking.
This gateway is LiteLLM. It returns HTTP 400 `UnsupportedParamsError` for
`max_completion_tokens` on `xai/grok-4.6` unless the body also includes
`allowed_openai_params`. The writer names `max_completion_tokens` and
`response_format` for `xai/*` on every base other than `api.x.ai`, and sets
`response_format` to `json_object`. `max_tokens` is not sent: it counts
thinking and the visible answer together.

Do not send `allowed_openai_params` for `google/*`. LiteLLM maps
`response_format` and `max_completion_tokens` natively for Gemini; naming them
forwards `response_format` raw, and Vertex returns 400 `Unknown name "type" at
'generation_config.response_format'`. `scripts/model-chat.js` names them for
`xai/*` only.

```bash
curl -sS "https://ai-gw.newpush.com/v1/models" \
  -H "Authorization: Bearer $AI_GW_API_TOKEN" \
  -H "Accept: application/json" \
  -H "User-Agent: noemi-reviewer/0.0.0 (+https://github.com/project-noemi/agents)"
```

## Google-native surface (Gemini only)

Base URL `https://ai-gw.newpush.com/google`. Model ids have **no** `google/`
prefix (`gemini-flash-latest`). `scripts/model-config.js` records this base as
`gateway.googleBase`; no caller in this repository uses it yet. The critic and
the reviewer use the OpenAI surface above.

Lab and example workflows use the stable alias `gemini-flash-latest`.
Runtime Flash selection is `resolveFlash()` in `scripts/resolve-gemini-model.js`.
Do not pin `gemini-3.6-flash` or `gemini-3.7-flash`.

## Errors

| HTTP | Meaning |
|---|---|
| 400 | Rejected parameter. `max_completion_tokens` without `allowed_openai_params` is this case for `xai/grok-4.6` |
| 401 | Missing or invalid virtual key |
| 403 JSON | Model not allowed on the key/team, or budget/RPM/TPM exhausted. Reported as `budget-or-forbidden` |
| 403 HTML (`Attention Required`, Cloudflare) | WAF challenge. Reported as `cloudflare-challenge` with `cf-ray` and `server` when those response headers are present. The HTML page is not logged. This is not a LiteLLM budget or model-access refusal |
| 422 / 429 / 400 with `type: budget_exceeded` | Budget spent. The status depends on the LiteLLM release |
| 429 | Rate limited — back off |
| 5xx | Retry with jitter |

`scripts/model-chat.js` reports a JSON 403, and any refusal whose body type is
`budget_exceeded` or `*_model_access_denied`, as `budget-or-forbidden` with
status 403. An HTML Cloudflare challenge is `cloudflare-challenge` at the same
HTTP status: the message names `cf-ray` and `server` when present and does not
include the page or the virtual key. A 403 of either kind is not retried.
The client also sends `x-litellm-timeout` so the gateway does not cut
a long Gemini Pro call at its 600-second default before the client's own
inactivity timeout. On any other non-2xx response, `cf-ray` and `server` are
appended when the response sent them.

This virtual key is not an xAI or Google credential. Do not open tickets with
those providers using it.

## Coding loop

```bash
infisical run --env=dev -- env AGENT_GH_USE_CLASSIC=1 \
  node coding-loop/run.js --repo newpush/newpush-agents --issue N \
  --scan --budget-ok --implement --open-pr
```

## Precedence

One config, `scripts/model-config.js`, serves the writer, the Stage B′ critic
and reviser, the doc critic, and the fleet reviewer (Decision
[2026-10-22-0001]):

- `AI_GW_API_TOKEN` or `AI_GW_API_KEY` set: every live model call goes through
  this gateway, even when `XAI_API_KEY` or `GCP_ACCESS_TOKEN` is also set.
- No gateway key: direct provider access. `XAI_API_KEY` to api.x.ai for the
  writer, application-default credentials to Vertex for Gemini.

| Stage | Env override | Unset or `auto` (Decision [2026-11-14-0001]) | Fallback |
|---|---|---|---|
| code (writer) | `XAI_CODE_MODEL` | highest Grok in the key's `xai/*` list (native writer rule) | `xai/grok-4.6` |
| plan (draft and revision) | `PLAN_MODEL` (any provider/id; bare id is Gemini) | not resolved: `gemini-4-*` ids carry no tier the Gemini resolver ranks | `google/gemini-4-argon` |
| plan critic | `GEMINI_CRITIC_MODEL`, else `GEMINI_REVIEW_MODEL` | highest Pro preview, else stable Pro, in the key's `google/gemini-*` list; never the plan model | `google/gemini-3.1-pro-preview` |
| pull-request review | `GEMINI_REVIEW_MODEL` | same rule as the critic | `google/gemini-3.1-pro-preview` |

The override names keep their native meaning. On the gateway a bare id gets
the provider prefix. `auto` or empty resolves from the key's model list
(`GET /v1/models`) with `resolveGatewayModel()` in `scripts/model-config.js`,
which uses `selectModel()` from `scripts/resolve-gemini-model.js`; the fallback
applies only when the list can't be read, is wildcard-only, or offers nothing
eligible. Retired Gemini ids are never resolved. An explicit pin the key
cannot call fails the run; nothing is substituted for a pin.
