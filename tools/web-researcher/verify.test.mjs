// verify.test.mjs - tests for verify.mjs. Run: node --test verify.test.mjs
// Uses only a local fake web server on 127.0.0.1; it never contacts the real internet.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import {
  toWords, cleanSnippet, htmlToText, indexPage, matchSnippet,
  isPrivateAddress, checkUrlAllowed, fetchPage, verifyReport, canonUrl,
} from "./verify.mjs";

const SNIPPET = "Consequently, even an agent that is secure against jailbreak attacks may still remain vulnerable to direct prompt injection.";
const PAGE_EXACT = `<html><head><style>p{color:red}</style><script>var x = "even an agent";</script></head>
  <body><nav>Menu</nav><p>Intro text. Consequently, even an agent that is secure against
  jailbreak attacks may still remain vulnerable to direct <b>prompt injection</b>.</p></body></html>`;
const PAGE_CHANGED = PAGE_EXACT.replace("remain vulnerable", "remains vulnerable");
const PAGE_OTHER = "<html><body><p>The term was first used in 2022 and later popularized by several authors in blog posts.</p></body></html>";

// ---------- fake server ----------
const hits = [];
const server = createServer((req, res) => {
  hits.push(req.url);
  const html = (body) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(body); };
  if (req.url === "/exact") return html(PAGE_EXACT);
  if (req.url === "/changed") return html(PAGE_CHANGED);
  if (req.url === "/other") return html(PAGE_OTHER);
  if (req.url === "/missing") { res.writeHead(404); return res.end("nope"); }
  if (req.url === "/pdf") { res.writeHead(200, { "content-type": "application/pdf" }); return res.end("%PDF-1.4"); }
  if (req.url === "/loop") { res.writeHead(302, { location: "/loop" }); return res.end(); }
  if (req.url === "/big") return html(`<p>${"word ".repeat(5000)}</p>`);
  if (req.url === "/slow") return; // never answers
  res.writeHead(404); res.end();
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
after(() => { server.closeAllConnections(); server.close(); });
const local = { allowPrivate: true };

// ---------- text helpers ----------
test("cleanSnippet removes trailing dots, cut-off word and footnote markers", () => {
  assert.deepEqual(cleanSnippet("Simon Willison drew the line in a 2024 post th..."), ["simon", "willison", "drew", "the", "line", "in", "a", "2024", "post"]);
  assert.deepEqual(cleanSnippet("popularized by\n\n[[8]..."), ["popularized"]);
  assert.deepEqual(cleanSnippet("Full sentence stays whole."), ["full", "sentence", "stays", "whole"]);
});

test("htmlToText drops scripts, styles, comments and decodes entities", () => {
  const text = htmlToText("<p>a &amp; b</p><script>alert(1)</script><style>x{}</style><!-- hidden --><p>c &#39;d&#39; &lt;e&gt;</p>");
  assert.deepEqual(toWords(text), ["a", "b", "c", "d", "e"]);
});

test("htmlToText stays fast on adversarial input", () => {
  const start = Date.now();
  htmlToText("<script ".repeat(100000) + "<!-- ".repeat(100000) + "< ".repeat(100000));
  assert.ok(Date.now() - start < 2000);
});

// ---------- matching ----------
const idx = (html) => indexPage(toWords(htmlToText(html)));

test("exact text across tags and line breaks is found", () => {
  assert.equal(matchSnippet(cleanSnippet(SNIPPET), idx(PAGE_EXACT)).status, "found");
});

test("one changed word gives partial (13 of 16 chunks)", () => {
  const m = matchSnippet(cleanSnippet(SNIPPET), idx(PAGE_CHANGED));
  assert.equal(m.status, "partial");
  assert.ok(Math.abs(m.ratio - 13 / 16) < 1e-9);
});

test("unrelated page is not_found", () => {
  assert.equal(matchSnippet(cleanSnippet(SNIPPET), idx(PAGE_OTHER)).status, "not_found");
});

test("same words in a different order are not_found", () => {
  const shuffled = toWords(SNIPPET).reverse().join(" ");
  assert.equal(matchSnippet(cleanSnippet(SNIPPET), idx(`<p>${shuffled}</p>`)).status, "not_found");
});

test("very short excerpt is unclear", () => {
  assert.equal(matchSnippet(cleanSnippet("prompt injection"), idx(PAGE_EXACT)).status, "unclear");
});

// ---------- URL safety ----------
test("private and special addresses are recognised", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.0.5", "172.16.0.1", "169.254.169.254", "0.0.0.0", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700:4700::1111"]) assert.equal(isPrivateAddress(ip), false, ip);
});

test("dangerous URLs are refused before any request", async () => {
  for (const u of ["file:///etc/passwd", "ftp://example.com/x", "http://user:pw@example.com/", "http://localhost/", "http://127.0.0.1/", "http://169.254.169.254/latest/meta-data/", "http://[::1]/", "https://example.com:8443/", "not a url"]) {
    assert.equal((await checkUrlAllowed(u)).ok, false, u);
  }
});

test("canonUrl ignores fragments and a trailing slash", () => {
  assert.equal(canonUrl("https://Example.com/a/#top"), canonUrl("https://example.com/a"));
});

// ---------- fetching ----------
test("the private address check is on by default", async () => {
  const r = await fetchPage(`${base}/exact`);
  assert.equal(r.ok, false);
  assert.equal(r.kind, "blocked");
});

test("fetch handles HTTP errors, PDFs, redirect loops, size limit and timeouts", async () => {
  assert.equal((await fetchPage(`${base}/missing`, local)).reason, "HTTP 404");
  assert.equal((await fetchPage(`${base}/pdf`, local)).kind, "skipped");
  assert.equal((await fetchPage(`${base}/loop`, local)).reason, "too many redirects");
  const big = await fetchPage(`${base}/big`, { ...local, maxBytes: 1000 });
  assert.equal(big.ok, true);
  assert.equal(big.truncated, true);
  assert.ok(big.body.length <= 1000);
  assert.equal((await fetchPage(`${base}/slow`, { ...local, timeoutMs: 200 })).reason, "timeout");
});

// ---------- whole report ----------
test("verifyReport gives the expected status for every case and never fetches unknown URLs", async () => {
  hits.length = 0;
  const cite = (n, path) => ({ n, url: `${base}${path}`, claim: `claim ${n}`, citedText: SNIPPET });
  const citations = [cite(1, "/exact"), cite(2, "/changed"), cite(3, "/other"), cite(4, "/missing"), cite(5, "/pdf"), cite(6, "/secret-not-in-results")];
  const data = {
    question: "test",
    answerText: `Something ${base}/exact and a made-up link https://evil.example/leak?data=secret.`,
    results: ["/exact", "/changed", "/other", "/missing", "/pdf"].map((p) => ({ url: `${base}${p}`, title: p })),
    // As research.mjs writes it: one source per cited URL, including the one not in the results.
    sources: citations.map((c) => ({ n: c.n, url: c.url, title: `source ${c.n}` })),
    citations,
  };
  const r = await verifyReport(data, local);
  assert.deepEqual(r.citations.map((c) => c.status), ["found", "partial", "not_found", "fetch_failed", "skipped", "blocked"]);
  assert.equal(hits.includes("/secret-not-in-results"), false);
  assert.equal(r.bodyUrlsNotInSearchResults, 1);
  assert.equal(r.bodyUrls.find((b) => !b.inSearchResults).url, "https://evil.example/leak?data=secret");
});
