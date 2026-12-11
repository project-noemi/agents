// research.mjs - Web Researcher, step 1: the researcher agent.
// Usage: node --env-file=.env research.mjs "your question"

import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-sonnet-5-5"; // change here if the model does not support web search
const MAX_SEARCHES = 3; // hard cap on searches per run (cost + least privilege)
const MAX_ROUNDS = 5; // hard cap on continuation rounds (pause_turn)

const question = process.argv.slice(2).join(" ").trim();
if (!question) {
  console.error('Usage: node --env-file=.env research.mjs "your question"');
  process.exit(1);
}

const apiKey = process.env.ANTHROPIC_API_KEY;
if (!apiKey) {
  console.error("ANTHROPIC_API_KEY is not set.");
  process.exit(1);
}

// The agent specification is the system prompt. In the repository it lives in
// agents/operations/ (single source of truth); a local copy next to this file is the fallback.
const specUrl = [
  new URL("../../agents/operations/web-researcher.md", import.meta.url),
  new URL("./web-researcher.md", import.meta.url),
].find((u) => existsSync(u));
if (!specUrl) {
  console.error(
    "web-researcher.md not found (looked in ../../agents/operations/ and next to this file).",
  );
  process.exit(1);
}
const spec = readFileSync(specUrl, "utf8");
const system =
  spec +
  "\n\n## Runtime\nYou run through the Claude API with the built-in web search tool only. " +
  "You cannot read or write files; the calling program saves your answer. " +
  "Keep the whole answer under about 700 words.";

const client = new Anthropic({ apiKey });
// web_search_20250305 = basic search, no code execution (newer versions can run code).
const tools = [
  { type: "web_search_20250305", name: "web_search", max_uses: MAX_SEARCHES },
];

let messages = [{ role: "user", content: question }];
let allContent = [];
const usage = { input: 0, output: 0, searches: 0 };
let stopReason = "";

for (let round = 1; round <= MAX_ROUNDS; round++) {
  const resp = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system,
    tools,
    messages,
  });
  usage.input += resp.usage.input_tokens;
  usage.output += resp.usage.output_tokens;
  usage.searches += resp.usage.server_tool_use?.web_search_requests ?? 0;
  allContent = [...allContent, ...resp.content];
  stopReason = resp.stop_reason;

  if (resp.stop_reason !== "pause_turn") break;
  // The API paused a long turn: send the paused message back unchanged to continue.
  messages = [...messages, { role: "assistant", content: resp.content }];
}

// Collect the answer text, the sources (from the API's citations) and the queries used.
const queries = [];
const results = []; // every URL the search tool returned (not only the cited ones)
const citations = []; // one entry per citation, for the later verification step
const sources = new Map(); // url -> { title, n }
let body = "";
for (const block of allContent) {
  if (block.type === "server_tool_use" && block.name === "web_search") {
    queries.push(block.input.query);
  }
  if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
    for (const r of block.content) {
      if (r.type === "web_search_result")
        results.push({ url: r.url, title: r.title });
    }
  }
  if (block.type === "text") {
    body += block.text;
    const ids = new Set();
    for (const c of block.citations ?? []) {
      if (c.type !== "web_search_result_location") continue;
      if (!sources.has(c.url))
        sources.set(c.url, { title: c.title, n: sources.size + 1 });
      ids.add(sources.get(c.url).n);
      citations.push({
        n: sources.get(c.url).n,
        url: c.url,
        title: c.title,
        citedText: c.cited_text,
        claim: block.text,
      });
    }
    if (ids.size) body += ` ${[...ids].map((n) => `[${n}]`).join("")}`;
  }
}

const notes = [];
if (stopReason === "pause_turn")
  notes.push(
    "Stopped after the maximum number of rounds; the answer may be incomplete.",
  );
if (stopReason === "max_tokens")
  notes.push("The answer was cut off (max_tokens reached).");

const report = [
  "# Research report",
  "",
  `Question: ${question}`,
  "",
  body.trim(),
  "",
  "## Sources",
  ...[...sources].map(([url, s]) => `${s.n}. ${s.title} - ${url}`),
  "",
  "## Search queries",
  ...queries.map((q) => `- ${q}`),
  "",
  "## Run info",
  `Model: ${MODEL}; searches: ${usage.searches}; tokens in/out: ${usage.input}/${usage.output}`,
  ...notes.map((n) => `Note: ${n}`),
].join("\n");

// The program, not the model, chooses the file name and the folder.
mkdirSync(new URL("./output/", import.meta.url), { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const fileName = `report-${stamp}.md`;
const dataName = `report-${stamp}.json`;
writeFileSync(new URL(`./output/${fileName}`, import.meta.url), report);
writeFileSync(
  new URL(`./output/${dataName}`, import.meta.url),
  JSON.stringify(
    {
      question,
      model: MODEL,
      queries,
      usage,
      stopReason,
      answerText: body.trim(),
      sources: [...sources].map(([url, s]) => ({
        n: s.n,
        url,
        title: s.title,
      })),
      results,
      citations,
    },
    null,
    2,
  ),
);

console.log(report);
console.log(`\nSaved: output/${fileName} and output/${dataName}`);
