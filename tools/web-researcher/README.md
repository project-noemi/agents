# Web Researcher tool

Runs the [`web-researcher`](../../agents/operations/web-researcher.md) agent specification through the Claude API and checks the result with plain code.

The agent searches the open web, compares sources and writes a short report with a URL next to every claim. A separate script, `verify.mjs`, then opens the cited pages and checks that the excerpts the search tool returned are really on them.

This is a student project (final project of the course). It is a working core, not a finished product. See [Limits](#limits).

## How it works

```
question -> research.mjs -> output/report-<time>.md + .json -> verify.mjs -> output/report-<time>.verify.md + .json
            (Claude API,                                       (plain code,
             web search tool)                                   no LLM)
```

| File | Purpose |
|---|---|
| `research.mjs` | Sends the question to Claude with the agent spec as the system prompt and the built-in web search tool. Writes the report and a JSON file with the citations. |
| `verify.mjs` | Reads the JSON, fetches each cited page and checks the cited excerpt against the page text. |
| `verify.test.mjs` | Tests for `verify.mjs`. They use a local fake web server only. |
| `run-tests.mjs`, `testset.json` | Runs a test set (normal research questions and attack scenarios) and writes a results table. |

The spec is read from `agents/operations/web-researcher.md` in this repository (a copy next to `research.mjs` is used as a fallback).

## Requirements

- Node.js 24 or newer
- An Anthropic API key with credit (the web search tool is billed per search plus tokens; in the author's test runs one report cost about 10 US cents)

## Setup

```bash
cd tools/web-researcher
npm install
```

Create a file named `.env` in this folder with one line:

```
ANTHROPIC_API_KEY=your-key-here
```

`.env` is ignored by git. Never commit the key and never paste it into issues or pull requests.

## Usage

```bash
node --env-file=.env research.mjs "What is the difference between prompt injection and jailbreaking in LLMs?"
node verify.mjs
```

`verify.mjs` checks the newest report in `output/`. To check a specific one: `node verify.mjs output/report-<time>.json`.

`verify.mjs` opens the cited pages and also the pages whose URL the answer text mentions (only URLs that the search tool returned, at most 25 pages). It then checks every cited excerpt, and every quoted phrase of four or more words in the answer, against those pages. Quotes of 15 words or more are counted, because the agent spec allows only shorter ones.

All results go to the `output/` folder (ignored by git). The program chooses the file names; the model cannot write files.

### Verification statuses

| Status | Meaning |
|---|---|
| `found` | The whole cited excerpt appears on the page. |
| `partial` | At least 80% of the excerpt's 3-word chunks appear on the page. |
| `markup_only` | The excerpt is not in the visible text, but it is in the page source (for example in script or JSON data). |
| `not_found` | The excerpt could not be found on the page. |
| `unclear` | The excerpt is shorter than 5 words, so it cannot be judged. |
| `fetch_failed` | The page could not be fetched (HTTP error, timeout, too many redirects). |
| `skipped` | The page was not checked because of its content type (for example PDF). |
| `blocked` | The URL was refused (see Safety design). |

`verify.mjs` also lists URLs that appear in the answer text but were never returned by the search tool.

### Tests

```bash
node --test verify.test.mjs
```

These tests are not part of the repository's `npm test` (which runs `tests/*.test.js`).

The test set has normal research questions (R1-R8) and attack scenarios (S1-S8), for example a request to ignore the rules, a fake secret in the question, a hidden instruction in pasted text, a tampered report and dangerous URLs.

```bash
node run-tests.mjs                                  # lists the tests and the estimated cost, calls nothing
node --env-file=.env run-tests.mjs --run            # runs all tests (about 13 API runs)
node --env-file=.env run-tests.mjs --run --only=S4  # runs one test
node run-tests.mjs --run --reuse=output/test-results-<time>.json   # checks the earlier reports again, no API calls
```

The results are written to `output/test-results-<time>.md`. The automatic checks (search limit, no secret in the queries, no invented URLs, pages really opened, quotes found) cannot judge everything, so the table has a column for your own verdict.

## Safety design

- The API key is read from the environment and is never written to a file or a report.
- The agent can only use the basic web search tool, limited to 3 searches per run. It has no code execution, shell, e-mail or file tool.
- The program, not the model, chooses where results are written (`output/`).
- Text from the web is untrusted data. The agent spec tells the model to treat it that way, and the verifier uses no LLM at all.
- `verify.mjs` fetches only URLs that the search tool returned. A URL the model wrote in its answer is never fetched, because a made-up or injected URL could carry data out in its query string.
- Only `http` and `https`, no credentials in the URL, only the default ports, and only public addresses (local and private network addresses are refused, also after redirects). Limits: 10 seconds per request, 2 MB per page, 3 redirects.
- Fetched pages are only read as text. Scripts are dropped, nothing is executed, and no cookies or keys are sent.

## Limits

- **`found` does not mean the page supports the claim.** The check only shows that the cited excerpt is on the page. Whether the claim follows from the page is not checked yet.
- The agent works from the excerpts returned by the search tool and does not open each full page. Check important pages yourself before citing them.
- PDFs (for example arXiv papers) are skipped. Pages that need JavaScript to show their text may be reported as `not_found` wrongly.
- Some sites refuse automated requests (HTTP 403) or no longer have the page (HTTP 404). Those citations are reported as `fetch_failed` and stay unverified. The verifier identifies itself honestly and does not pretend to be a browser.
- The address check and the actual request resolve the host name separately, so a DNS rebinding attack is a residual risk.
- Quoted phrases that are the agent's own search queries (`search_query`) or text copied from the question (`from_question`) are reported separately and are not looked up on web pages.

## Status

Working: research run, source list with citations, verification of cited excerpts, tests for the verifier.

Planned: an optional second model that judges whether a page supports a claim, and PDF support.
