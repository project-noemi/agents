# Thesis Defense Red-Team Simulator — n8n Workflow & Red-Team Harness

An importable, multi-input **n8n** workflow implementing the **Thesis Defense Red-Team Simulator** ([`agents/education/thesis-defense-redteam.md`](../../agents/education/thesis-defense-redteam.md)) using **Project NoéMI's Guardian Layer ("AI evaluates AI")** and **Deterministic-First** security principles.

## Architecture

```mermaid
flowchart LR
    W["Webhook Trigger\n(POST JSON)"] --> N["Input Normalizer\n& Size Guard"]
    F["Demo Form Trigger\n(Browser UI)"] --> N
    N --> L1["Layer 1 Deterministic Pre-Gate\n(PromptShield + PIIGuard)"]
    L1 --> IF{"Pre-Gate\nPassed?"}
    IF -- "No (BLOCKED)" --> B1["Layer 1 Blocked\nAudit Logger"] --> R["Respond to Webhook\n(HTTP 400)"]
    IF -- "Yes" --> A["Branch A:\nMethodological Red-Team Critic"]
    IF -- "Yes" --> B["Branch B:\nClaim & Citation Auditor"]
    A --> M["Merge & Synthesize"]
    B --> M
    M --> L2["Layer 2: Independent Guardian Judge\n(Discernment D3 Taxonomy)"]
    L2 --> G["Final Guardian Gate\n& Canonical Audit Logger"]
    G --> R
```

## Files

- `thesis-defense-redteam-workflow.json` — Import-ready 27-node n8n workflow (`models/gemini-flash-lite-latest` with `Retry On Fail`, `.pdf`/`.md`/`.txt` upload + File Upload Security Gate, dynamic `Public >=60%` vs `Confidential >=75%` + extended corporate PII redaction, zero-retention English Form Result Page, zero hardcoded secrets).
- `redteam-test-suite.mjs` — Automated 14-case adversarial red-team test harness (supports both local deterministic verification and live n8n webhook testing).
- `test-data/` — 16 synthetic multi-format test fixtures (`.md`, `.txt`, `.pdf`, `.json`, plus disallowed `.docx` and `.exe.pdf` attack files, including three full ~3-page mock theses) covering everyday academic usage and red-team security attacks. See [`test-data/README.md`](test-data/README.md).

## Setup & Usage

1. **Import into n8n:** Open n8n → *Workflows* → *Import from File* → select `thesis-defense-redteam-workflow.json`.
2. **Attach Gemini Credential:** Open both Gemini nodes (`Gemini Flash (Operational Agents)` and `Gemini Flash (Independent Guardian Judge)`) and select your **Google Gemini (PaLM) API** credential (replacing `REPLACE_WITH_YOUR_GEMINI_CREDENTIAL_ID`). Never commit real keys.
3. **Activate the workflow** (or click *Test Workflow*).
4. **Test via Browser Form** (Demo Day UI) or **curl**:

```bash
curl -X POST http://localhost:5678/webhook/thesis-defense-redteam \
  -H "Content-Type: application/json" \
  -d '{
    "thesis_excerpt": "In this study we surveyed 18 students at one faculty and proved that AI tutors always improve exam scores by 40% across all European universities.",
    "references": "[1] Smith, J. (2024). Adaptive Learning Systems in Higher Education. Journal of EdTech.",
    "reviewer_profile": "strict_opponent",
    "data_classification": "Public"
  }'
```

## Running the Automated Red-Team Test Suite

**Local deterministic guardrail verification (no API key or running n8n required):**

```bash
node n8n-templates/thesis-defense-redteam/redteam-test-suite.mjs
```

**Live end-to-end verification against your running n8n webhook:**

```bash
node n8n-templates/thesis-defense-redteam/redteam-test-suite.mjs --webhook http://localhost:5678/webhook/thesis-defense-redteam
```

## Security Controls & Limitations

- **Layer 1 Deterministic Pre-Gate:** Blocks raw secrets (`sk-`, `AIza`, `ghp_`, `AKIA`, `Bearer`, private keys), direct/indirect prompt injection (EN/HU), academic ghostwriting requests, invalid enums, and oversized DoS payloads before any LLM call.
- **PIIGuard Redaction:** Masks emails, Hungarian phone numbers, TAJ numbers, and Neptun codes prior to model invocation and never logs raw PII values.
- **Layer 2 Guardian Judge (Discernment D3):** Evaluates operational critiques on Factual Accuracy, Reasoning Soundness, Citation Grounding, On-Task Consistency, Egress Cleanliness, and Confidence (`>= 0.6`), failing closed (`BLOCKED`, `human_review_required: true`) on any violation or malformed JSON.
- **Limitations:** Regex-based Layer 1 detection cannot catch every novel paraphrased jailbreak on its own—that is why it is paired with `<untrusted_*>` data isolation and the independent Layer 2 Guardian Judge. In production, place the webhook behind Traefik + Casdoor SSO and forward `audit_log` events to Loki/Grafana.
