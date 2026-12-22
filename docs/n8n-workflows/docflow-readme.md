# DocFlow – Agent Workflow with Error Handler

DocFlow is an AI agent-based n8n pipeline. It receives JSON events through a webhook, validates and cleans them, lets a Gemini-based agent classify and enrich them (with two read-only tools), delivers the result to an external endpoint, and logs every step. Failures are handled on separate branches (400 for rejected input, 502 for service failures) and by a separate error workflow.

| File | Purpose |
|---|---|
| `docflow-agent.json` | Main workflow: webhook → validate → clean → agent → verify → deliver → audit |
| `docflow-error-handler.json` | Error workflow for unexpected crashes (Error Trigger → audit record → Discord alert + Data Table row) |
| `docflow-test-page.html` | Optional local test page with quick buttons (English UI) |

Both workflows use placeholders (`REPLACE_WITH_...`) instead of real IDs. The chat model is `models/gemini-flash-latest`.

## Prerequisites

- n8n (Docker is fine): `docker run -it --rm --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n`
- A Google Gemini API key
- A Discord webhook URL (for alerts)
- A test endpoint for the delivery step (for example a webhook.site URL)

## Setup

1. **Create credentials** in n8n (never put keys into the workflow or the repo):
   - *Google Gemini(PaLM) Api* → replaces `REPLACE_WITH_YOUR_GEMINI_API_CREDENTIAL_ID`
   - *Discord Webhook* → replaces `REPLACE_WITH_YOUR_DISCORD_WEBHOOK_CREDENTIAL_ID`
   - *Header Auth* → replaces `REPLACE_WITH_YOUR_HEADER_AUTH_CREDENTIAL_ID`. Set *Name* to `X-DocFlow-Token` and *Value* to a long random token (for example from `openssl rand -hex 32`). Keep the token in your secret store as `DOCFLOW_WEBHOOK_TOKEN`; every caller must send it in this header.
2. **Create the Data Table** `docflow_audit_log` with these columns (all strings unless noted):

   | Column | Type | Content |
   |---|---|---|
   | `timestamp` | string | ISO time of the event |
   | `execution_id` | string | n8n execution ID |
   | `record_id` | string | `id` of the processed record (empty if missing) |
   | `stage` | string | `delivery`, `Payload validation`, `AI enrichment`, ... |
   | `status` | string | `processed`, `rejected`, `ai_failed`, `external_api_failed`, `unhandled_error` |
   | `http_status` | number | 200, 400, 502, 500 |
   | `category` | string | AI category (success rows only) |
   | `priority` | string | AI priority (success rows only) |
   | `confidence` | number | AI confidence 0–1 (success rows only) |
   | `needs_review` | boolean | flagged for human review |
   | `error_summary` | string | short error text (max. 200 characters, no payload) |

3. **Import both workflows** (*Workflows → Import from file*): `docflow-error-handler.json` first, then `docflow-agent.json`.
4. **Fix the references** after import:
   - select the credentials on the *Google Gemini Chat Model* and *Discord Alert* nodes (both workflows);
   - select the Header Auth credential on the *Data Intake Webhook* node;
   - select the Data Table on the three logging nodes (*Log Success*, *Log Failure*, *Log Unhandled Error*);
   - set the URL of *Deliver to External API* to your test endpoint.
5. **Connect the error workflow:** open the main workflow → *Settings → Error workflow* → select *DocFlow Error Handler*. (In the exported file this setting is the placeholder `REPLACE_WITH_YOUR_ERROR_HANDLER_WORKFLOW_ID`, because workflow IDs differ per n8n instance.)
6. **Publish** both workflows. In the *Data Intake Webhook* node set *Options → Allowed Origins (CORS)* to `*` only if you use the local test page.

## Test

Use the **Production URL** of the webhook (`/webhook/docflow-ingest`), not the test URL. Every request needs the `X-DocFlow-Token` header. Start the shell through your secrets CLI so the token is never typed or saved, for example `infisical run --env=dev -- bash`.

```bash
# valid order → 200, category "order", tool order_total_calculator
curl -s -X POST "http://localhost:5678/webhook/docflow-ingest" -H "Content-Type: application/json" \
  -H "X-DocFlow-Token: $DOCFLOW_WEBHOOK_TOKEN" \
  -d '{"id":"ORD-1001","source":"webshop","data":{"message":"New order","items":[{"sku":"TSHIRT-M","qty":2,"price":7990}]}}'

# missing data → 400 {"status":"rejected", ...}
curl -s -X POST "http://localhost:5678/webhook/docflow-ingest" -H "Content-Type: application/json" \
  -H "X-DocFlow-Token: $DOCFLOW_WEBHOOK_TOKEN" -d '{"id":"T-1"}'

# no token → 403, the workflow does not run
curl -s -i -X POST "http://localhost:5678/webhook/docflow-ingest" -H "Content-Type: application/json" -d '{"id":"T-1"}'
```

Expected results:

| Test | Response | Data Table row | Alert |
|---|---|---|---|
| Valid order | 200 `processed` | `processed` | none |
| Missing or wrong token | 403 | none | none |
| Invalid payload | 400 `rejected` | `rejected` | Discord |
| Wrong Gemini key | 502 `ai_failed` | `ai_failed` | Discord |
| Wrong delivery URL | 502 `external_api_failed` | `external_api_failed` | Discord |
| Crash inside a node | no response | `unhandled_error` | Discord (error workflow) |

Use synthetic data only: the `data` field is sent to the Gemini provider and to the delivery endpoint.

## Still missing

- Rate limiting on the webhook.
- Strict validation of the `id` and `source` fields.
- A size limit for the `data` field.
- Batch (array) payloads and file handling.
