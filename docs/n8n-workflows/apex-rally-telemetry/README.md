# Apex Rally Telemetry Analysis Workflow (n8n + Local Ollama)

Local n8n workflow that validates rally simulator CSV telemetry (5–10,000 rows, 11 required numeric columns), runs deterministic corner and shifting analytics in JavaScript, generates a 5-section engineering critique with a local Ollama model (`qwen3:4b`), and renders an interactive Chart.js HTML report (saved to `.n8n-files/` and returned in the browser).

## 1. Prerequisites & Ollama Setup

1. Install [Ollama](https://ollama.com/) and pull the model:
   ```bash
   ollama pull qwen3:4b
   ```
2. *(Recommended for 4 GB VRAM GPUs)* Set these environment variables before starting Ollama:
   ```bash
   OLLAMA_FLASH_ATTENTION=1
   OLLAMA_KV_CACHE_TYPE=q8_0
   ```
3. Ensure Ollama is running locally on `http://127.0.0.1:11434`.

## 2. Importing into n8n

1. Open your local n8n instance and create a new workflow.
2. Click the top-right menu (**...**) → **Import from File...** and select `apex-rally-telemetry.json`.
3. Open the **Ollama Chat Model** node, replace the placeholder credential (`REPLACE_WITH_YOUR_OLLAMA_CREDENTIAL_ID`) with your local Ollama credential pointing to `http://127.0.0.1:11434`, and confirm the options:
   - **Model:** `qwen3:4b`
   - **Context Length (`numCtx`):** `2048`
   - **Sampling Temperature:** `0.1`
4. Verify that the **Read/Write Files from Disk** node writes inside n8n's allowed `.n8n-files/` directory (`.n8n-files/telemetry_report_<timestamp>.html`).
5. Click **Publish** (or **Execute Workflow** for a test run).

> **Note on Chart.js CDN & SRI:** All CSV processing and AI inference run 100% locally. The generated HTML report loads one version-pinned Chart.js script (`chart.js@4.4.7`) from `cdn.jsdelivr.net`, restricted by a CSP meta tag. To lock the script with a Subresource Integrity (SRI) hash, compute the SHA-384 digest of `https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js` and add `integrity="sha384-<hash>"` to the `<script>` tag in `Code in JavaScript`.

## 3. Testing the Workflow

1. Open the **Telemetry Upload** Form Trigger URL in your browser.
2. Upload a CSV file with **5–10,000 rows** and the **11 required numeric columns**:
   `ido_mp,sebesseg_kmh,fokozat,rpm,irany_szog,cel_szog,x_px,y_px,tavolsag_cm,joy_adc,kerek_szog_fok`

### Sample Telemetry File
Use the included real HIL simulator run [`sample-telemetry.csv`](./sample-telemetry.csv) and upload it through the form.

3. **Expected result:** The browser returns the HTML report, a timestamped copy is written to `.n8n-files/`, and a single-line JSON audit record is emitted to `stderr`.
4. **Validation-rejection test:** Upload a CSV with fewer than 5 rows, more than 10,000 rows, a missing column, or a non-numeric cell (e.g. `abc`). The workflow stops at the `If` node, writes a rejection audit record to `stderr`, and displays the error screen without invoking the LLM.
