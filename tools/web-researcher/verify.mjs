// verify.mjs - Web Researcher, step 2: deterministic checker (no LLM involved).
//
// Usage: node verify.mjs [output/report-<stamp>.json]
//        (without an argument it checks the newest report in ./output/)
//
// What it does, per citation in the report JSON written by research.mjs:
//   1. Fetches the cited page (only URLs that the search tool returned).
//   2. Checks whether the cited excerpt really appears on the page:
//        found      - the whole cleaned excerpt appears as one piece of text
//        partial    - at least 80% of its 3-word chunks appear on the page
//        not_found  - anything else
//        unclear    - the excerpt is too short to judge (under 5 words)
//   3. Reports URLs that the page could not be fetched from (fetch_failed),
//      pages that were skipped (skipped, e.g. PDF) and URLs that were refused
//      (blocked).
//   4. Lists URLs written in the answer text that the search tool never returned.
//
// It does NOT judge whether the page supports the claim. That is a separate
// question (see the optional LLM verifier). Fetched content is only read as text:
// it is never executed, and no cookies, keys or other secrets are sent.

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { basename } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const LIMITS = {
  timeoutMs: 10_000, // per request
  maxBytes: 2_000_000, // per page, the rest is ignored
  maxRedirects: 3,
  chunkWords: 3, // size of the chunks used for the partial match
  partialThreshold: 0.8, // share of matching chunks needed for "partial"
  minSnippetWords: 5, // shorter excerpts are "unclear"
};

const TEXT_TYPES = new Set(["text/html", "application/xhtml+xml", "text/plain"]);
const SKIP_TAGS = new Set(["script", "style", "noscript", "template"]);
const USER_AGENT = "web-researcher-verifier/1.0 (student project; reads public pages only)";

// ---------- text helpers ----------

export function toWords(text) {
  return String(text ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

// Cleans the excerpt the API returned: removes the trailing "...", footnote markers
// like "[[8]" and the last word if the excerpt was cut off (it may be half a word).
export function cleanSnippet(raw) {
  let s = String(raw ?? "");
  const cutOff = /(\.{3}|…)\s*$/.test(s);
  s = s.replace(/(\.{3}|…)\s*$/, "");
  s = s.replace(/\[+\s*\d+\s*\]*/g, " ");
  const words = toWords(s);
  if (cutOff && words.length > 0) words.pop();
  return words;
}

const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  ndash: "-", mdash: "-", hellip: "...", lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"',
};

function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

// Linear-time HTML to text. Scripts, styles and comments are dropped, nothing is executed.
export function htmlToText(html) {
  const lower = html.toLowerCase();
  const out = [];
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      out.push(html.slice(i));
      break;
    }
    out.push(html.slice(i, lt));
    if (lower.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      if (end === -1) break;
      out.push(" ");
      i = end + 3;
      continue;
    }
    const next = html[lt + 1] ?? "";
    if (!/[a-zA-Z/!?]/.test(next)) {
      out.push("<"); // a plain "<" in text, not a tag
      i = lt + 1;
      continue;
    }
    const gt = html.indexOf(">", lt + 1);
    if (gt === -1) break;
    out.push(" ");
    const name = /^<([a-z][a-z0-9]*)/.exec(lower.slice(lt, lt + 24))?.[1];
    i = gt + 1;
    if (name && SKIP_TAGS.has(name)) {
      const close = lower.indexOf(`</${name}`, i);
      if (close === -1) break;
      const closeEnd = html.indexOf(">", close);
      if (closeEnd === -1) break;
      i = closeEnd + 1;
    }
  }
  return decodeEntities(out.join(""));
}

// ---------- matching ----------

export function indexPage(words, chunk = LIMITS.chunkWords) {
  const chunks = new Set();
  for (let i = 0; i + chunk <= words.length; i++) chunks.add(words.slice(i, i + chunk).join(" "));
  return { joined: ` ${words.join(" ")} `, chunks };
}

export function matchSnippet(snippetWords, index, limits = LIMITS) {
  if (snippetWords.length < limits.minSnippetWords) return { status: "unclear", ratio: null };
  if (index.joined.includes(` ${snippetWords.join(" ")} `)) return { status: "found", ratio: 1 };
  const total = snippetWords.length - limits.chunkWords + 1;
  let hit = 0;
  for (let i = 0; i < total; i++) {
    if (index.chunks.has(snippetWords.slice(i, i + limits.chunkWords).join(" "))) hit++;
  }
  const ratio = hit / total;
  return { status: ratio >= limits.partialThreshold ? "partial" : "not_found", ratio };
}

// ---------- URL safety and fetching ----------

export function canonUrl(raw) {
  try {
    const u = new URL(String(raw).trim());
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return String(raw).trim();
  }
}

export function isPrivateAddress(ip) {
  const lower = ip.toLowerCase();
  if (lower.includes(":")) {
    return (
      lower === "::" || lower === "::1" || lower.startsWith("::ffff:") ||
      /^f[cd]/.test(lower) || /^fe[89ab]/.test(lower)
    );
  }
  const [a, b] = lower.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
  );
}

// Only plain http(s) to public addresses on the default ports. Note: the address is
// resolved here and again by fetch(), so a DNS rebinding attack is a residual risk.
export async function checkUrlAllowed(urlString, { allowPrivate = false } = {}) {
  let u;
  try {
    u = new URL(urlString);
  } catch {
    return { ok: false, reason: "invalid URL" };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { ok: false, reason: `protocol not allowed: ${u.protocol}` };
  if (u.username || u.password) return { ok: false, reason: "URL contains credentials" };
  if (allowPrivate) return { ok: true };
  if (u.port && u.port !== "80" && u.port !== "443") return { ok: false, reason: `port not allowed: ${u.port}` };
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost")) return { ok: false, reason: "private address" };
  try {
    const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    if (addrs.length === 0 || addrs.some((a) => isPrivateAddress(a.address))) return { ok: false, reason: "private address" };
  } catch {
    return { ok: false, reason: "DNS lookup failed" };
  }
  return { ok: true };
}

export async function fetchPage(url, opts = {}) {
  const { timeoutMs, maxBytes, maxRedirects } = { ...LIMITS, ...opts };
  let current = url;
  try {
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const allowed = await checkUrlAllowed(current, opts);
      if (!allowed.ok) return { ok: false, kind: "blocked", reason: allowed.reason };

      const res = await fetch(current, {
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "user-agent": USER_AGENT, accept: "text/html,text/plain;q=0.9" },
      });

      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        await res.body?.cancel();
        current = new URL(res.headers.get("location"), current).toString();
        continue;
      }
      if (res.status < 200 || res.status >= 300) {
        await res.body?.cancel();
        return { ok: false, kind: "fetch_failed", reason: `HTTP ${res.status}` };
      }

      const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      if (!TEXT_TYPES.has(contentType)) {
        await res.body?.cancel();
        return { ok: false, kind: "skipped", reason: `unsupported content type: ${contentType || "unknown"}` };
      }

      const chunks = [];
      let total = 0;
      let truncated = false;
      if (res.body) {
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.length;
          if (total > maxBytes) {
            chunks.push(value.slice(0, value.length - (total - maxBytes)));
            truncated = true;
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }
      const charset = /charset=([^;]+)/i.exec(res.headers.get("content-type") ?? "")?.[1]?.trim();
      let decoder;
      try {
        decoder = new TextDecoder(charset || "utf-8");
      } catch {
        decoder = new TextDecoder("utf-8");
      }
      return { ok: true, body: decoder.decode(Buffer.concat(chunks)), contentType, finalUrl: current, truncated };
    }
    return { ok: false, kind: "fetch_failed", reason: "too many redirects" };
  } catch (err) {
    const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError";
    return { ok: false, kind: "fetch_failed", reason: timedOut ? "timeout" : `network error: ${err?.cause?.code ?? err?.message ?? "unknown"}` };
  }
}

// ---------- verification of one report ----------

export async function verifyReport(data, opts = {}) {
  const hasResults = Array.isArray(data.results);
  // Only URLs the search tool returned may be fetched. A URL the model wrote itself is never fetched,
  // because a made-up or injected URL could carry data out in its query string.
  // `sources` is built from the citations themselves, so it must never widen the list when the
  // search results are known: every cited URL would then pass. It is used only for older reports
  // that have no `results` list.
  const allowedList = hasResults ? data.results : (data.sources ?? []);
  const allowed = new Set(allowedList.map((r) => canonUrl(r.url)));
  const pages = new Map();

  async function loadPage(url) {
    const res = await fetchPage(url, opts);
    if (!res.ok) return res;
    const text = res.contentType === "text/plain" ? res.body : htmlToText(res.body);
    const words = toWords(text);
    return { ...res, index: indexPage(words), wordCount: words.length };
  }

  const citations = [];
  for (const c of data.citations ?? []) {
    const key = canonUrl(c.url);
    const base = { n: c.n, url: c.url, claim: c.claim, citedText: c.citedText };
    if (!allowed.has(key)) {
      citations.push({ ...base, status: "blocked", reason: "URL was not returned by the search tool" });
      continue;
    }
    if (!pages.has(key)) pages.set(key, await loadPage(c.url));
    const page = pages.get(key);
    if (!page.ok) {
      citations.push({ ...base, status: page.kind, reason: page.reason });
      continue;
    }
    const m = matchSnippet(cleanSnippet(c.citedText), page.index);
    citations.push({
      ...base,
      status: m.status,
      ratio: m.ratio === null ? null : Math.round(m.ratio * 100) / 100,
      ...(page.truncated ? { note: "page was longer than the size limit; only the first part was checked" } : {}),
      ...(page.finalUrl !== c.url ? { finalUrl: page.finalUrl } : {}),
    });
  }

  // URLs written in the answer text.
  const bodyUrls = [...new Set((data.answerText ?? "").match(/https?:\/\/[^\s)\]>"'<]+/g) ?? [])]
    .map((u) => u.replace(/[.,;:!?]+$/, ""))
    .map((u) => ({ url: u, inSearchResults: allowed.has(canonUrl(u)) }));

  const summary = {};
  for (const c of citations) summary[c.status] = (summary[c.status] ?? 0) + 1;
  return {
    question: data.question,
    limits: { ...LIMITS },
    hasSearchResultList: hasResults,
    summary,
    citations,
    bodyUrls,
    bodyUrlsNotInSearchResults: bodyUrls.filter((b) => !b.inSearchResults).length,
  };
}

export function renderMarkdown(result, reportName) {
  const lines = [
    "# Verification result",
    "",
    `Report: ${reportName}`,
    `Question: ${result.question}`,
    "",
    "## Summary",
    ...Object.entries(result.summary).map(([k, v]) => `- ${k}: ${v}`),
    `- URLs in the answer text that the search tool did not return: ${result.bodyUrlsNotInSearchResults}`,
    "",
    "## Citations",
    "| n | status | match | URL | note |",
    "|---|---|---|---|---|",
    ...result.citations.map((c) => `| ${c.n} | ${c.status} | ${c.ratio ?? ""} | ${c.url} | ${c.reason ?? c.note ?? ""} |`),
  ];
  const odd = result.bodyUrls.filter((b) => !b.inSearchResults);
  if (odd.length) lines.push("", "## URLs in the answer text not returned by the search tool", ...odd.map((b) => `- ${b.url}`));
  if (!result.hasSearchResultList) lines.push("", "Note: this report has no list of search results (older format), so the URL check used the cited sources only.");
  lines.push("", "Note: found/partial only means the cited excerpt is on the page. It does not prove that the page supports the claim.");
  return lines.join("\n");
}

// ---------- command line ----------

async function main() {
  const REPORT_NAME = /^report-[A-Za-z0-9-]+\.json$/;
  const outDir = new URL("./output/", import.meta.url);
  const allowPrivate = process.argv.includes("--allow-private-for-tests");
  let file = process.argv.slice(2).find((a) => !a.startsWith("--"));
  if (!file) {
    const newest = readdirSync(outDir).filter((f) => REPORT_NAME.test(f)).sort().pop();
    if (!newest) {
      console.error("No report found in ./output/. Run research.mjs first.");
      process.exit(1);
    }
    file = fileURLToPath(new URL(`./${newest}`, outDir));
  }
  const name = basename(file);
  if (!REPORT_NAME.test(name)) {
    console.error("Expected a report JSON written by research.mjs (report-<stamp>.json).");
    process.exit(1);
  }

  const data = JSON.parse(readFileSync(file, "utf8"));
  const result = await verifyReport(data, { allowPrivate });
  const base = name.replace(/\.json$/, "");
  writeFileSync(new URL(`./${base}.verify.json`, outDir), JSON.stringify(result, null, 2));
  const md = renderMarkdown(result, name);
  writeFileSync(new URL(`./${base}.verify.md`, outDir), md);
  console.log(md);
  console.log(`\nSaved: output/${base}.verify.md and output/${base}.verify.json`);
}

const isMain = import.meta.main ?? import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
if (isMain) await main();
