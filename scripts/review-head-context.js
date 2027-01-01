'use strict';

/**
 * Bounded, line-numbered head source for the AI reviewer
 * (Decision [2027-01-01-0001], issue #791).
 *
 * A diff hides unchanged lines between its hunks, and the reviewer reported
 * such lines as missing. This module reads the modified files at the reviewed
 * head commit through the contents API (never a checkout) and renders them for
 * the prompt. Everything it returns is untrusted pull-request content; the
 * prompt places it inside the same security boundary as the diff.
 *
 * Every changed file ends up with a status (`full`, `partial`, `none`) and, if
 * not `full`, a reason, so neither the model nor the review comment can mistake
 * partial context for a complete one. A failed read is a reason, never a throw.
 */

const { scanOutboundText } = require('../coding-loop/scan.js');

/** Total cap for the block. About 30K tokens. */
const DEFAULT_MAX_CONTEXT_CHARS = 120000;
/**
 * Kept for head source even when the diff fills its own cap. Large diffs are
 * where hunks hide the most, and #734 itself had such a diff. Diff cap plus
 * this is 460K characters, about 115K tokens, below the 200K pricing tier.
 */
const RESERVED_CONTEXT_CHARS = 60000;
/** Above this a file is shown as windows around its hunks. */
const MAX_CONTEXT_FILE_CHARS = 30000;
const MAX_CONTEXT_FILES = 60;
const WINDOW_LINES = 40;
const FETCH_CONCURRENCY = 5;
/** Share of the budget kept for naming files that have no source. */
const MAX_NOTES_CHARS = 8000;

const SENSITIVE_NAMES = [
  /^\.env(?:rc|\..+)?$/,
  /\.(?:pem|key|p12|pfx|jks|keystore|kdbx|tfvars|tfvars\.json|tfstate|tfstate\.backup)$/,
  /^id_(?:rsa|dsa|ecdsa|ed25519)$/,
  /^\.(?:npmrc|pypirc|netrc|htpasswd|git-credentials)$/,
  /^credentials(?:\.json)?$/,
  /^service[-_]?account.*\.json$/,
  /^secrets?\.(?:json|ya?ml|toml)$/,
];
const ENV_INVENTORY = /^\.env\..*(?:template|example|sample)$/;

function isSensitivePath(file) {
  const name = String(file).split('/').pop().toLowerCase();
  if (ENV_INVENTORY.test(name)) return false;
  return SENSITIVE_NAMES.some((re) => re.test(name));
}

/** AI_REVIEW_MAX_CONTEXT_CHARS; `0` turns the block off. */
function reviewMaxContextChars(env = process.env) {
  const raw = String((env && env.AI_REVIEW_MAX_CONTEXT_CHARS) ?? '').trim();
  return /^\d+$/.test(raw) ? Number(raw) : DEFAULT_MAX_CONTEXT_CHARS;
}

/** Characters available for head source next to a diff of `diffChars`. */
function contextBudget({ maxContextChars, maxDiffChars, diffChars }) {
  return Math.min(maxContextChars, Math.max(RESERVED_CONTEXT_CHARS, maxDiffChars - diffChars));
}

/** New-side line ranges of a unified diff's hunks. */
function parseHunkRanges(patch) {
  const ranges = [];
  for (const m of String(patch || '').matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const start = Math.max(1, Number(m[1]));
    const count = m[2] === undefined ? 1 : Number(m[2]);
    ranges.push({ start, end: start + Math.max(count, 1) - 1 });
  }
  return ranges;
}

/** Hunk ranges widened by WINDOW_LINES, clamped to the file, overlaps merged. */
function windowsAround(ranges, lineCount) {
  const windows = [];
  for (const r of [...ranges].sort((a, b) => a.start - b.start)) {
    const start = Math.max(1, r.start - WINDOW_LINES);
    const end = Math.min(lineCount, r.end + WINDOW_LINES);
    if (start > end) continue;
    const last = windows[windows.length - 1];
    if (last && start <= last.end + 1) last.end = Math.max(last.end, end);
    else windows.push({ start, end });
  }
  return windows;
}

/** Keep untrusted text from closing the block that holds it. */
function neutralize(text) {
  return text.replace(/<(?=\/?head_source)/gi, '&lt;');
}

/**
 * One file's numbered source, at most MAX_CONTEXT_FILE_CHARS. Each source line
 * starts with `<n>| `; only this function writes unnumbered lines.
 */
function renderHeadSource(source, patch) {
  const lines = source.split(/\r?\n/);
  if (lines[lines.length - 1] === '') lines.pop();
  // A lone CR would start a new, unnumbered line in some renderings.
  const numbered = lines.map((line, i) => `${i + 1}| ${neutralize(line.replace(/\r/g, '\\r'))}`);
  const whole = numbered.join('\n');
  if (whole.length <= MAX_CONTEXT_FILE_CHARS) return { status: 'full', text: whole, lineCount: lines.length };

  const gap = (from, to) => (from > to ? [] : [`[lines ${from}-${to} not shown]`]);
  const parts = [];
  // Room for the closing gap note.
  let used = 60;
  let next = 1;
  for (const w of windowsAround(parseHunkRanges(patch), lines.length)) {
    const block = [...gap(next, w.start - 1), ...numbered.slice(w.start - 1, w.end)];
    const size = block.reduce((n, line) => n + line.length + 1, 0);
    if (used + size > MAX_CONTEXT_FILE_CHARS) break;
    parts.push(...block);
    used += size;
    next = w.end + 1;
  }
  if (!parts.length) return { status: 'none', text: '', lineCount: lines.length };
  parts.push(...gap(next, lines.length));
  return { status: 'partial', text: parts.join('\n'), lineCount: lines.length };
}

/** A file with no source. `label` is the fixed text used in the PR comment. */
function without(file, label, reason = label, countable = true) {
  return { file, status: 'none', label, reason, countable };
}

/** Files that need no request: nothing unchanged to show, or never to be read. */
function skipReason(f) {
  if (f.status === 'removed') return without(f.filename, 'deleted', 'deleted in this pull request', false);
  if (f.status === 'added') return without(f.filename, 'new', 'new file; the diff holds all of its content unless it says otherwise', false);
  if (f.status === 'renamed' && f.changes === 0) return without(f.filename, 'renamed', 'renamed without content changes', false);
  if (isSensitivePath(f.filename)) return without(f.filename, 'withheld (credentials)', 'withheld: a credential file path');
  return null;
}

/** Turn a contents API reply into a rendered entry. */
function readReply(f, reply) {
  if (!reply || reply.type !== 'file') return without(f.filename, 'not a regular file');
  if (reply.encoding !== 'base64' || typeof reply.content !== 'string') {
    return without(f.filename, 'too large', 'too large for the contents API');
  }
  const bytes = Buffer.from(reply.content, 'base64');
  let source;
  try {
    source = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return without(f.filename, 'binary', 'binary or not UTF-8 text');
  }
  if (source.includes('\0')) return without(f.filename, 'binary');
  // The whole file is scanned, not only the part shown.
  if (scanOutboundText(source).status !== 'APPROVED') {
    return without(f.filename, 'withheld (credentials)', 'withheld: text matches a credential pattern');
  }
  const rendered = renderHeadSource(source, f.patch);
  if (rendered.status === 'none') return without(f.filename, 'too large', 'too large to show around its changes');
  const shown = rendered.status === 'full' ? 'whole file' : 'in part';
  return {
    file: f.filename,
    status: rendered.status,
    countable: true,
    block: `=== ${neutralize(JSON.stringify(f.filename))} (${shown}, ${rendered.lineCount} lines) ===\n${rendered.text}\n`,
  };
}

/**
 * Read the candidates a few at a time. After an error that is not a 404 no
 * further batch starts: an outage or a missing permission would fail every
 * file, each after its own retries.
 */
async function readFiles(candidates, fetchFile) {
  const entries = new Map();
  let stopped = false;
  for (let i = 0; i < candidates.length; i += FETCH_CONCURRENCY) {
    const batch = candidates.slice(i, i + FETCH_CONCURRENCY);
    await Promise.all(batch.map(async (f) => {
      if (stopped) {
        entries.set(f.filename, without(f.filename, 'unavailable', 'not read after an earlier GitHub API error'));
        return;
      }
      try {
        entries.set(f.filename, readReply(f, await fetchFile(f.filename)));
      } catch (err) {
        // Status only: the message can quote the response body.
        const status = Number.isInteger(err && err.status) ? ` ${err.status}` : '';
        if (!err || err.status !== 404) stopped = true;
        entries.set(f.filename, without(f.filename, 'unavailable', `GitHub API error${status}`));
      }
    }));
  }
  return entries;
}

/** One line per file without source, within `cap` characters. */
function renderNotes(files, cap) {
  const missing = files.filter((f) => f.status === 'none');
  if (!missing.length) return '';
  const lines = ['Changed files without head source:'];
  let used = lines[0].length + 1;
  for (let i = 0; i < missing.length; i += 1) {
    const line = `- ${neutralize(JSON.stringify(missing[i].file))}: ${missing[i].reason}`;
    // Room for the closing line.
    if (used + line.length + 1 > cap - 60) {
      const rest = missing.length - i;
      lines.push(`- ${rest} more changed file${rest === 1 ? '' : 's'} without source`);
      break;
    }
    lines.push(line);
    used += line.length + 1;
  }
  return `${lines.join('\n')}\n`;
}

/**
 * @param {{ headSha: string, files: object[], budget: number,
 *   fetchFile: (filename: string) => Promise<object> }} input
 *   `files` are entries of GitHub's "list pull request files" reply and
 *   `fetchFile` returns the contents API reply at the head commit.
 * @returns {Promise<{ headSha: string, text: string, files: object[] }>}
 */
async function buildHeadContext({ headSha, files, budget, fetchFile }) {
  const entries = new Map();
  const candidates = [];
  for (const f of files) {
    const skip = skipReason(f);
    if (skip) entries.set(f.filename, skip);
    else if (budget <= 0) entries.set(f.filename, without(f.filename, 'over budget', 'no context budget left'));
    else if (candidates.length >= MAX_CONTEXT_FILES) entries.set(f.filename, without(f.filename, 'over budget', `file limit of ${MAX_CONTEXT_FILES} reached`));
    else candidates.push(f);
  }
  for (const [name, entry] of await readFiles(candidates, fetchFile)) entries.set(name, entry);

  // Smallest first, so one large file cannot crowd out the others.
  const notesCap = Math.min(MAX_NOTES_CHARS, Math.floor(Math.max(budget, 0) / 4));
  let left = budget - notesCap;
  const withSource = [...entries.values()].filter((e) => e.block).sort((a, b) => a.block.length - b.block.length);
  for (const e of withSource) {
    if (e.block.length + 1 <= left) left -= e.block.length + 1;
    else entries.set(e.file, without(e.file, 'over budget', 'context budget reached'));
  }

  const ordered = files.map((f) => entries.get(f.filename));
  const blocks = ordered.filter((e) => e.block).map((e) => e.block);
  const notes = notesCap > 0 ? renderNotes(ordered, notesCap) : '';
  return {
    headSha,
    text: [...blocks, ...(notes ? [notes] : [])].join('\n'),
    files: ordered.map(({ block, ...rest }) => rest),
  };
}

/**
 * Coverage for the PR comment. Counts and fixed labels only: a file name is
 * untrusted and could carry a forged result marker.
 */
function summarizeCoverage({ headSha, files }) {
  const modified = files.filter((f) => f.countable);
  if (!modified.length) return 'not needed (no modified files)';
  const shown = modified.filter((f) => f.status !== 'none');
  const partial = shown.filter((f) => f.status === 'partial').length;
  const counts = new Map();
  for (const f of modified) {
    if (f.status === 'none') counts.set(f.label, (counts.get(f.label) || 0) + 1);
  }
  const gaps = [...counts].map(([label, n]) => `${n} ${label}`).join(', ');
  return `supplied for ${shown.length} of ${modified.length} modified files at \`${String(headSha).slice(0, 8)}\``
    + `${partial ? ` (${partial} in part)` : ''}${gaps ? `. Not supplied: ${gaps}` : ''}.`;
}

module.exports = {
  DEFAULT_MAX_CONTEXT_CHARS,
  MAX_CONTEXT_FILES,
  MAX_CONTEXT_FILE_CHARS,
  RESERVED_CONTEXT_CHARS,
  buildHeadContext,
  contextBudget,
  isSensitivePath,
  parseHunkRanges,
  renderHeadSource,
  reviewMaxContextChars,
  summarizeCoverage,
};
