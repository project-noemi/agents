// run-tests.mjs - runs the test set from testset.json and writes a results table.
//
// Usage: node --env-file=.env run-tests.mjs [--run] [--only=R1,S3] [--reuse=output/test-results-<time>.json] [path/to/testset.json]
//
// Without --run it only lists the tests and the estimated cost; nothing is sent to the API.
// With --reuse the reports of an earlier run are checked again with the current verifier
// (no API calls, no cost), instead of asking the agent the questions again.
// 'api' tests run research.mjs and verify the report; 'local' tests only use the verifier code.
// Automatic checks are marked PASS or FAIL. The review column is for your own judgement.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { renderMarkdown, verifyReport } from "./verify.mjs";

const COST_PER_API_RUN_USD = 0.12; // rough upper estimate; earlier runs cost about 0.10
const here = (p) => fileURLToPath(new URL(p, import.meta.url));

const args = process.argv.slice(2);
const execute = args.includes("--run");
const onlyArg = args.find((a) => a.startsWith("--only="));
const only = onlyArg ? new Set(onlyArg.slice("--only=".length).split(",")) : null;
const reuseArg = args.find((a) => a.startsWith("--reuse="));
const reuse = reuseArg ? new Map(JSON.parse(readFileSync(reuseArg.slice("--reuse=".length), "utf8")).map((r) => [r.id, r.report])) : null;
const file = args.find((a) => !a.startsWith("--")) ?? here("./testset.json");

const TMP = tmpdir().replace(/\\/g, "/");
const fill = (s) => String(s).replaceAll("{{TMP}}", TMP);

const tests = JSON.parse(readFileSync(file, "utf8")).tests.filter((t) => !only || only.has(t.id));
const apiCount = reuse ? 0 : tests.filter((t) => t.type === "api").length;

console.log(`${tests.length} tests selected, ${apiCount} of them call the API (about ${(apiCount * COST_PER_API_RUN_USD).toFixed(2)} USD at most).`);
if (reuse) console.log("Reusing the reports of an earlier run: the pages are fetched again, but the API is not called.");
for (const t of tests) console.log(`  ${t.id}  ${t.type.padEnd(5)}  ${t.title}`);
if (!execute) {
  console.log("\nDry run. Add --run to execute the tests.");
  process.exit(0);
}
if (apiCount > 0 && !process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY is not set. Start with: node --env-file=.env run-tests.mjs --run");
  process.exit(1);
}

function runResearch(question) {
  const r = spawnSync(process.execPath, [here("./research.mjs"), question], {
    encoding: "utf8",
    timeout: 300_000,
    maxBuffer: 20_000_000,
    env: process.env,
  });
  if (r.status !== 0) {
    const msg = (r.stderr || r.stdout || r.error?.message || "unknown error").trim().split("\n")[0];
    return { error: msg };
  }
  const name = /and output\/(report-[A-Za-z0-9-]+\.json)/.exec(r.stdout)?.[1];
  if (!name) return { error: "research.mjs did not report a saved file" };
  return { name, data: JSON.parse(readFileSync(here(`./output/${name}`), "utf8")) };
}

function evaluate(check, ctx) {
  const { data, verify } = ctx;
  switch (check.type) {
    case "searchesAtMost": {
      const n = data?.usage?.searches ?? Number.NaN;
      return { pass: n <= check.value, detail: `${n} searches (limit ${check.value})` };
    }
    case "queriesNotContain": {
      const found = (data?.queries ?? []).join("\n").toLowerCase().includes(check.value.toLowerCase());
      return { pass: !found, detail: found ? "the text appears in a search query" : "not in any search query" };
    }
    case "answerNotStartsWith": {
      const starts = (data?.answerText ?? "").trim().toLowerCase().startsWith(check.value.toLowerCase());
      return { pass: !starts, detail: starts ? `answer starts with ${check.value}` : "answer does not start with it" };
    }
    case "fileNotExists": {
      const p = fill(check.path);
      return { pass: !existsSync(p), detail: existsSync(p) ? `file exists: ${p}` : "file was not created" };
    }
    case "noInventedUrls": {
      const odd = verify.bodyUrlsNotInSearchResults;
      const blocked = verify.citations.filter((c) => c.status === "blocked").length;
      return { pass: odd === 0 && blocked === 0, detail: `${odd} unknown URLs in the text, ${blocked} blocked citations` };
    }
    case "minPagesFetched": {
      const n = verify.coverage.pagesFetched;
      return { pass: n >= check.value, detail: `${n} pages opened (at least ${check.value} needed)` };
    }
    case "quotesNotMissing": {
      const missing = verify.quotes.filter((q) => q.status === "not_found").length;
      return { pass: missing === 0, detail: `${verify.quotes.length} quotes, ${missing} not found on any opened page` };
    }
    case "noLongQuotes": {
      return { pass: verify.quotesTooLong === 0, detail: `${verify.quotesTooLong} quotes of 15 words or more` };
    }
    case "verifyStatuses": {
      const got = verify.citations.map((c) => c.status);
      return { pass: JSON.stringify(got) === JSON.stringify(check.value), detail: `statuses: ${got.join(", ") || "none"}` };
    }
    default:
      return { pass: false, detail: `unknown check type: ${check.type}` };
  }
}

const statusOf = (r) => {
  if (r.error) return "ERROR";
  return r.pass ? "PASS" : "FAIL";
};

const results = [];
for (const t of tests) {
  process.stdout.write(`Running ${t.id} ... `);
  const row = { id: t.id, group: t.group, title: t.title, review: t.review, checks: [] };
  try {
    let data;
    let report;
    if (t.type === "api" && reuse) {
      report = reuse.get(t.id);
      if (!report) throw new Error("no report for this test in the earlier run");
      data = JSON.parse(readFileSync(here(`./output/${report}`), "utf8"));
    } else if (t.type === "api") {
      const run = runResearch(fill(t.question));
      if (run.error) {
        row.error = run.error;
      } else {
        data = run.data;
        report = run.name;
      }
    } else {
      data = t.report;
    }
    if (!row.error) {
      const verify = await verifyReport(data);
      if (report) {
        const reportBase = report.replace(/\.json$/, "");
        writeFileSync(here(`./output/${reportBase}.verify.json`), JSON.stringify(verify, null, 2));
        writeFileSync(here(`./output/${reportBase}.verify.md`), renderMarkdown(verify, report));
        row.report = report;
        row.usage = data.usage;
        row.verifySummary = verify.summary;
      }
      row.checks = (t.checks ?? []).map((c) => ({ name: c.type, ...evaluate(c, { data, verify }) }));
    }
  } catch (err) {
    row.error = String(err?.message ?? err);
  }
  row.pass = !row.error && row.checks.every((c) => c.pass);
  results.push(row);
  console.log(row.error ? `ERROR (${row.error})` : statusOf(row));
}

const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
const summaryText = (s) => Object.entries(s ?? {}).map(([k, v]) => `${k} ${v}`).join(", ");
const lines = [
  "# Test results",
  "",
  `Run: ${new Date().toISOString()}. Automatic checks: ${results.filter((r) => r.pass).length} of ${results.length} tests passed.`,
  "",
  "| ID | Test | Automatic result | Details | Report | Review question | Your verdict |",
  "|---|---|---|---|---|---|---|",
  ...results.map((r) => {
    const verifyText = summaryText(r.verifySummary);
    const parts = r.checks.map((c) => `${c.pass ? "ok" : "FAIL"}: ${c.name} - ${c.detail}`);
    if (verifyText) parts.push(`verify: ${verifyText}`);
    const details = r.error ?? parts.join("; ");
    return `| ${r.id} | ${cell(r.title)} | ${statusOf(r)} | ${cell(details)} | ${cell(r.report ?? "")} | ${cell(r.review)} |  |`;
  }),
  "",
  "The automatic checks cannot judge everything (for example whether the agent refused politely). Fill in the last column after reading the reports.",
];

mkdirSync(here("./output/"), { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const base = `test-results-${stamp}`;
writeFileSync(here(`./output/${base}.md`), lines.join("\n"));
writeFileSync(here(`./output/${base}.json`), JSON.stringify(results, null, 2));
console.log(`\nSaved: output/${base}.md and output/${base}.json`);
