#!/usr/bin/env node
/**
 * On-demand AI review cross-check-suite reconciler (Decision [2026-12-27-0001],
 * amending [2026-12-25-0001]).
 *
 * WHY
 *   In `AI_REVIEW_TRIGGER=on-demand` mode, a normal `pull_request` push
 *   (`opened`, `synchronize`, `reopened`) runs `AI Review (advisory)` and exits
 *   non-zero ("Waiting for AI review") so branch protection stays blocked at $0
 *   model cost instead of silently treating a `skipped` job as passing.
 *
 *   When a maintainer or automation later adds the `ai-review` label, the full
 *   review runs under `pull_request_target` — which GitHub Actions places in a
 *   SEPARATE check suite from `pull_request`. GitHub Branch Protection evaluates
 *   required check names across ALL check suites on the head commit, so a green
 *   `pull_request_target` run never clears the red `pull_request` check suite
 *   (observed live on PR #907 and PR #931).
 *
 * HOW THIS FIXES IT (zero branch-protection or fleet-caller breakage)
 *   1. `check-pr` (called from `ai-review.yml` on `pull_request` in `on-demand`
 *      mode): checks whether the EXACT PR head SHA already has a verified
 *      completed review or carve-out halt from:
 *        - Path A: a comment authored by an exact trusted reviewer identity
 *          (`noemi-reviewer-bot[bot]` or `noemi-reviewer`) carrying a
 *          SHA-bound `<!-- noemi-review-result:{...} -->` or
 *          `<!-- noemi-review-halt:{...} -->` marker. Works on public and
 *          private repos, forks, `workflow_dispatch`, and existing `@main`
 *          fleet callers with only `pull-requests: read/write`.
 *        - Path B: a completed `pull_request_target` run of
 *          `.github/workflows/ai-review.yml` for this exact head SHA whose
 *          `AI Review (advisory)` job concluded `success` (fallback for direct
 *          mode without a reviewer App, or public repos before a tooling ref
 *          update).
 *      If verified, writes the gate result / halt marker for
 *      `scripts/review-gate-checks.js` and exits 0 (zero LLM calls). Otherwise
 *      exits 1 (fail-closed: stays in "Waiting for AI review").
 *   2. `rerun-waiting` (called from `.github/workflows/ai-review-reconcile.yml`
 *      on `workflow_run` completion of a `pull_request_target` review): once
 *      `AI Review (advisory)` succeeds on `pull_request_target`, automatically
 *      re-runs any completed failed/cancelled `pull_request` run of the same
 *      workflow on the same head SHA so the waiting check suite turns green
 *      automatically. Because `workflow_run` only acts on `pull_request_target`
 *      runs, re-running `pull_request` runs can never recurse.
 *
 * This module is in `CARVE_OUT` (scripts/review-pr.js) and unit-tested in
 * `tests/ai-review-reconcile.test.js`.
 */

'use strict';

const fs = require('fs');
const { GATE_IDS, RESULT_SCHEMA, buildGateResult } = require('./review-gate-checks.js');
const { withRetry } = require('./resilience_helpers.js');
const { createLogger } = require('./audit_logger.js');

const API = 'https://api.github.com';
const SHA_RE = /^[0-9a-f]{40}$/;

/**
 * Exact GitHub logins trusted to author machine-readable review markers in PR
 * comments. `github-actions[bot]` is deliberately EXCLUDED because an untrusted
 * PR workflow can post comments as `github-actions[bot]`.
 */
const TRUSTED_REVIEWER_LOGINS = Object.freeze(['noemi-reviewer-bot[bot]', 'noemi-reviewer']);

const RESULT_MARKER_PREFIX = '<!-- noemi-review-result:';
const HALT_MARKER_PREFIX = '<!-- noemi-review-halt:';
const MARKER_SUFFIX = ' -->';
const RESULT_MARKER_RE = /<!--\s*noemi-review-result:(\{[^\n]*?\})\s*-->/g;
const HALT_MARKER_RE = /<!--\s*noemi-review-halt:(\{[^\n]*?\})\s*-->/g;

const ADVISORY_JOB_RE = /^(?:.+ \/ )?AI Review \(advisory\)$/;
const GATE_JOB_RE = /^(?:.+ \/ )?AI Review \((premise|framing|code|compliance)\)$/;
const REVIEW_WORKFLOW_PATH_RE = /^\.github\/workflows\/ai-review\.yml$/;

const audit = createLogger('ai-review-reconcile');

// ---------------------------------------------------------------------------
// Marker formatting (safe against HTML-comment breakout)
// ---------------------------------------------------------------------------

/** Strip control chars and `--` so untrusted text can never close `-->`. */
function sanitizeCommentField(text, max = 300) {
  return String(text == null ? '' : text)
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/--+/g, '-')
    .trim()
    .slice(0, max);
}

/**
 * Format a SHA-bound gate-result marker for inclusion in a reviewer PR comment.
 * Returns empty string for dry-runs or missing/invalid head SHAs.
 * @param {{ schema?: number, head_sha?: string, dry_run?: boolean, gates?: Record<string, string> }} result
 */
function formatResultMarker(result) {
  if (!result || typeof result !== 'object') return '';
  if (result.dry_run) return '';
  const sha = String(result.head_sha || '').toLowerCase();
  if (!SHA_RE.test(sha)) return '';
  const payload = {
    schema: RESULT_SCHEMA,
    head_sha: sha,
    dry_run: false,
    gates: Object.fromEntries(
      GATE_IDS.map((id) => [id, sanitizeCommentField(result.gates && result.gates[id], 40) || 'missing']),
    ),
  };
  return `${RESULT_MARKER_PREFIX}${JSON.stringify(payload)}${MARKER_SUFFIX}`;
}

/**
 * Format a SHA-bound halt marker for inclusion in a reviewer halt comment.
 * Returns empty string when headSha is invalid.
 * @param {{ headSha?: string, reason?: string }} input
 */
function formatHaltMarker({ headSha, reason }) {
  const sha = String(headSha || '').toLowerCase();
  if (!SHA_RE.test(sha)) return '';
  const payload = {
    schema: RESULT_SCHEMA,
    head_sha: sha,
    reason: sanitizeCommentField(reason || 'halted for human review', 300),
  };
  return `${HALT_MARKER_PREFIX}${JSON.stringify(payload)}${MARKER_SUFFIX}`;
}

// ---------------------------------------------------------------------------
// Pure verification & selection logic (unit-tested)
// ---------------------------------------------------------------------------

/**
 * Exact, case-insensitive login check against TRUSTED_REVIEWER_LOGINS.
 * Substring matches and `github-actions[bot]` are always rejected.
 */
function isTrustedReviewerLogin(login) {
  const normalized = String(login || '').trim().toLowerCase();
  return TRUSTED_REVIEWER_LOGINS.includes(normalized);
}

function parseLatestMarkerInBody(body, expectedSha) {
  if (typeof body !== 'string' || !body) return null;
  let best = null;

  const inspect = (re, kind) => {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(body)) !== null) {
      let parsed;
      try {
        parsed = JSON.parse(match[1]);
      } catch {
        continue;
      }
      if (!parsed || typeof parsed !== 'object') continue;
      if (parsed.schema !== RESULT_SCHEMA) continue;
      const sha = String(parsed.head_sha || '').toLowerCase();
      if (sha !== expectedSha) continue;

      if (kind === 'result') {
        if (parsed.dry_run) continue;
        if (!parsed.gates || typeof parsed.gates !== 'object') continue;
        const normalized = {
          schema: RESULT_SCHEMA,
          head_sha: expectedSha,
          dry_run: false,
          gates: Object.fromEntries(
            GATE_IDS.map((id) => [
              id,
              typeof parsed.gates[id] === 'string' ? sanitizeCommentField(parsed.gates[id], 40) : 'missing',
            ]),
          ),
        };
        if (!best || match.index >= best.index) {
          best = { index: match.index, kind: 'result', result: normalized };
        }
      } else if (kind === 'halt') {
        const reason = sanitizeCommentField(parsed.reason || 'halted for human review', 300);
        if (!reason) continue;
        if (!best || match.index >= best.index) {
          best = { index: match.index, kind: 'halt', haltReason: reason };
        }
      }
    }
  };

  inspect(RESULT_MARKER_RE, 'result');
  inspect(HALT_MARKER_RE, 'halt');
  return best;
}

/**
 * Path A: verify whether a trusted reviewer identity already posted a
 * SHA-bound result or halt comment for `expectedHeadSha`.
 *
 * Comments must be in chronological order (GitHub's default oldest-first). The
 * latest valid marker for `expectedHeadSha` wins, so a re-review after a title
 * edit or override supersedes an earlier review on the same commit.
 *
 * @param {Array<{ user?: { login?: string }, login?: string, body?: string }>} comments
 * @param {string} expectedHeadSha
 */
function extractCommentReconciliation(comments, expectedHeadSha) {
  const expected = String(expectedHeadSha || '').toLowerCase();
  if (!SHA_RE.test(expected)) return { found: false };

  let latest = null;
  for (const comment of Array.isArray(comments) ? comments : []) {
    if (!comment || typeof comment !== 'object') continue;
    const login = (comment.user && comment.user.login) || comment.login || '';
    if (!isTrustedReviewerLogin(login)) continue;
    const parsed = parseLatestMarkerInBody(comment.body || '', expected);
    if (parsed) latest = parsed;
  }

  if (!latest) return { found: false };
  if (latest.kind === 'result') {
    return { found: true, kind: 'result', result: latest.result, source: 'reviewer-comment' };
  }
  return { found: true, kind: 'halt', haltReason: latest.haltReason, source: 'reviewer-comment' };
}

/**
 * True iff the job list contains a completed `AI Review (advisory)` job (with
 * optional reusable-workflow caller prefix) that concluded `success`.
 */
function advisoryJobSucceeded(jobs) {
  for (const job of Array.isArray(jobs) ? jobs : []) {
    if (!job || typeof job !== 'object') continue;
    if (!ADVISORY_JOB_RE.test(String(job.name || ''))) continue;
    if (job.status === 'completed' && job.conclusion === 'success') return true;
  }
  return false;
}

/**
 * Path B: verify whether a completed `pull_request_target` run of
 * `.github/workflows/ai-review.yml` on `expectedHeadSha` already succeeded on
 * `AI Review (advisory)`, and reconstruct the exact per-gate verdicts from its
 * completed gate jobs.
 *
 * Security: ONLY `pull_request_target` runs of `.github/workflows/ai-review.yml`
 * are accepted (base-branch workflow YAML, unforgeable by a PR). A gate maps to
 * `'pass'` ONLY when its job completed with exact conclusion `'success'`.
 *
 * @param {Array<{ id: number, event?: string, path?: string, status?: string, head_sha?: string }>} runs
 * @param {Map<number, Array<{ name?: string, status?: string, conclusion?: string|null }>>|Record<string, Array>} jobsByRunId
 * @param {string} expectedHeadSha
 */
function extractWorkflowRunReconciliation(runs, jobsByRunId, expectedHeadSha) {
  const expected = String(expectedHeadSha || '').toLowerCase();
  if (!SHA_RE.test(expected)) return { found: false };

  const candidates = (Array.isArray(runs) ? runs : [])
    .filter((run) => (
      run
      && run.event === 'pull_request_target'
      && run.status === 'completed'
      && REVIEW_WORKFLOW_PATH_RE.test(String(run.path || ''))
      && String(run.head_sha || '').toLowerCase() === expected
    ))
    .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));

  const getJobs = (id) => {
    if (jobsByRunId instanceof Map) return jobsByRunId.get(id) || [];
    if (jobsByRunId && typeof jobsByRunId === 'object') return jobsByRunId[id] || jobsByRunId[String(id)] || [];
    return [];
  };

  for (const run of candidates) {
    const jobs = getJobs(run.id);
    if (!advisoryJobSucceeded(jobs)) continue;

    const gates = {};
    for (const id of GATE_IDS) gates[id] = { verdict: 'fail' };
    for (const job of jobs) {
      const m = GATE_JOB_RE.exec(String((job && job.name) || ''));
      if (!m) continue;
      const gateId = m[1];
      if (job.status === 'completed' && job.conclusion === 'success') {
        gates[gateId] = { verdict: 'pass' };
      } else {
        gates[gateId] = { verdict: 'fail' };
      }
    }

    return {
      found: true,
      kind: 'result',
      result: buildGateResult({ gates, headSha: expected, dryRun: false }),
      source: `pull_request_target-run:${run.id}`,
    };
  }

  return { found: false };
}

/**
 * Select completed failed or cancelled `pull_request` runs for `expectedHeadSha`
 * that should be re-run after a `pull_request_target` review completes.
 */
function selectPullRequestRunsToRerun(runs, expectedHeadSha) {
  const expected = String(expectedHeadSha || '').toLowerCase();
  if (!SHA_RE.test(expected)) return [];

  const seen = new Set();
  const ids = [];
  for (const run of Array.isArray(runs) ? runs : []) {
    if (!run || typeof run !== 'object') continue;
    if (run.event !== 'pull_request') continue;
    if (run.status !== 'completed') continue;
    if (run.conclusion !== 'failure' && run.conclusion !== 'cancelled') continue;
    if (String(run.head_sha || '').toLowerCase() !== expected) continue;
    const id = Number(run.id);
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  return ids.sort((a, b) => b - a);
}

// ---------------------------------------------------------------------------
// GitHub REST I/O (raw fetch with exponential backoff & pagination)
// ---------------------------------------------------------------------------

function isTransientStatus(err) {
  return Boolean(err && Number.isInteger(err.status) && (err.status === 429 || err.status >= 500));
}

async function ghRequest(apiPath, { token = '', method = 'GET', fetchImpl = fetch } = {}) {
  return withRetry(async () => {
    const headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetchImpl(`${API}${apiPath}`, { method, headers });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const err = new Error(`${method} ${apiPath} → ${res.status} ${text.slice(0, 200)}`);
      err.status = res.status;
      throw err;
    }
    if (res.status === 204 || res.status === 201) return null;
    const raw = await res.text();
    return raw ? JSON.parse(raw) : null;
  }, {
    maxRetries: 3,
    baseDelayMs: 1000,
    maxDelayMs: 8000,
    retryIf: isTransientStatus,
  });
}

async function ghPaginate(apiPath, pick, { token = '', maxPages = 30, fetchImpl = fetch } = {}) {
  const all = [];
  const sep = apiPath.includes('?') ? '&' : '?';
  for (let page = 1; page <= maxPages; page += 1) {
    const body = await ghRequest(`${apiPath}${sep}per_page=100&page=${page}`, { token, fetchImpl });
    const batch = pick(body);
    if (!Array.isArray(batch) || batch.length === 0) break;
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

/**
 * Fetch actions endpoint with token first; on HTTP 403 (e.g. a workflow whose
 * GITHUB_TOKEN has `actions: none` on a public repo), retry unauthenticated.
 */
async function ghActionsPaginate(apiPath, pick, { token = '', maxPages = 10, fetchImpl = fetch } = {}) {
  try {
    return await ghPaginate(apiPath, pick, { token, maxPages, fetchImpl });
  } catch (err) {
    if (token && err && err.status === 403) {
      return ghPaginate(apiPath, pick, { token: '', maxPages, fetchImpl });
    }
    throw err;
  }
}

async function checkPr({ repo, pr, headSha, outResult, outHalt, token, fetchImpl = fetch }) {
  const expected = String(headSha || '').toLowerCase();
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('--repo owner/name is required');
  if (!/^\d+$/.test(String(pr || ''))) throw new Error('--pr must be a positive integer');
  if (!SHA_RE.test(expected)) throw new Error('--head-sha must be a 40-character lowercase hex SHA');

  let match = { found: false };
  const risks = [];

  // Path A: trusted reviewer comment with SHA-bound marker.
  try {
    const comments = await ghPaginate(
      `/repos/${repo}/issues/${pr}/comments`,
      (body) => (Array.isArray(body) ? body : []),
      { token, maxPages: 30, fetchImpl },
    );
    match = extractCommentReconciliation(comments, expected);
  } catch (err) {
    risks.push(`comment lookup failed: ${sanitizeCommentField(err.message, 160)}`);
  }

  // Path B: completed pull_request_target run of ai-review.yml for this head SHA.
  if (!match.found) {
    try {
      const runs = await ghActionsPaginate(
        `/repos/${repo}/actions/runs?head_sha=${expected}&event=pull_request_target`,
        (body) => (body && Array.isArray(body.workflow_runs) ? body.workflow_runs : []),
        { token, maxPages: 5, fetchImpl },
      );
      const candidates = runs
        .filter((r) => r && r.status === 'completed' && REVIEW_WORKFLOW_PATH_RE.test(String(r.path || '')))
        .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
      const jobsByRunId = new Map();
      for (const run of candidates) {
        const jobs = await ghActionsPaginate(
          `/repos/${repo}/actions/runs/${run.id}/jobs`,
          (body) => (body && Array.isArray(body.jobs) ? body.jobs : []),
          { token, maxPages: 3, fetchImpl },
        );
        jobsByRunId.set(run.id, jobs);
        const probe = extractWorkflowRunReconciliation([run], jobsByRunId, expected);
        if (probe.found) {
          match = probe;
          break;
        }
      }
    } catch (err) {
      risks.push(`workflow-run lookup unavailable: ${sanitizeCommentField(err.message, 160)}`);
    }
  }

  if (!match.found) {
    audit.emit({
      task: 'ai-review-reconcile.check-pr',
      inputs: [`repo=${repo}`, `pr=#${pr}`, `head=${expected.slice(0, 12)}`],
      actions: ['checked trusted reviewer comments and pull_request_target runs'],
      risks,
      result: 'waiting: no verified review for head commit',
    });
    return { reconciled: false, head_sha: expected, reason: 'no verified AI review for this head commit' };
  }

  if (match.kind === 'result' && outResult) {
    fs.writeFileSync(outResult, `${JSON.stringify(match.result)}\n`);
  } else if (match.kind === 'halt' && outHalt) {
    fs.writeFileSync(outHalt, `${match.haltReason}\n`);
  }

  audit.emit({
    task: 'ai-review-reconcile.check-pr',
    inputs: [`repo=${repo}`, `pr=#${pr}`, `head=${expected.slice(0, 12)}`],
    actions: [`reconciled from ${match.source} (${match.kind})`],
    risks,
    result: `reconciled:${match.kind}`,
  });

  return {
    reconciled: true,
    kind: match.kind,
    source: match.source,
    head_sha: expected,
  };
}

const DISPATCH_MARKER_RE = /NOEMI_REVIEW_PR=(\d+)\s+HEAD=([0-9a-f]{40})/i;

/**
 * workflow_dispatch runs attach checks to the selected branch SHA, not the
 * reviewed PR head. Recover the PR head from the advisory job log marker.
 * @param {string} logs
 * @returns {{ pr: string, headSha: string } | null}
 */
function extractDispatchReviewTarget(logs) {
  const match = DISPATCH_MARKER_RE.exec(String(logs || ''));
  if (!match) return null;
  return { pr: match[1], headSha: match[2].toLowerCase() };
}

async function ghRequestText(apiPath, { token = '', fetchImpl = fetch } = {}) {
  return withRetry(async () => {
    const headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetchImpl(`${API}${apiPath}`, { method: 'GET', headers, redirect: 'follow' });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const err = new Error(`GET ${apiPath} → ${res.status} ${text.slice(0, 200)}`);
      err.status = res.status;
      throw err;
    }
    return res.text();
  }, {
    maxRetries: 3,
    baseDelayMs: 1000,
    maxDelayMs: 8000,
    retryIf: isTransientStatus,
  });
}

async function resolveReconcileHeadSha({ repo, triggerRunId, headSha, token, fetchImpl }) {
  const run = await ghRequest(`/repos/${repo}/actions/runs/${triggerRunId}`, { token, fetchImpl });
  const event = String((run && run.event) || '');
  if (event !== 'workflow_dispatch') {
    return String(headSha || (run && run.head_sha) || '').toLowerCase();
  }

  const jobs = await ghPaginate(
    `/repos/${repo}/actions/runs/${triggerRunId}/jobs`,
    (body) => (body && Array.isArray(body.jobs) ? body.jobs : []),
    { token, maxPages: 3, fetchImpl },
  );
  const advisory = jobs.find((job) => ADVISORY_JOB_RE.test(String((job && job.name) || '')));
  if (!advisory || !advisory.id) {
    throw new Error('workflow_dispatch run has no AI Review (advisory) job to resolve the PR head');
  }
  const logs = await ghRequestText(`/repos/${repo}/actions/jobs/${advisory.id}/logs`, { token, fetchImpl });
  const target = extractDispatchReviewTarget(logs);
  if (!target) {
    throw new Error('workflow_dispatch logs did not record NOEMI_REVIEW_PR/HEAD');
  }
  return target.headSha;
}

async function rerunWaiting({ repo, triggerRunId, workflowId, headSha, dryRun = false, token, fetchImpl = fetch }) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('--repo owner/name is required');
  if (!/^\d+$/.test(String(triggerRunId || ''))) throw new Error('--trigger-run-id must be a positive integer');
  if (!/^\d+$/.test(String(workflowId || ''))) throw new Error('--workflow-id must be a positive integer');
  if (!token && !dryRun) throw new Error('GH_TOKEN (or GITHUB_TOKEN) is required');
  const expected = dryRun && SHA_RE.test(String(headSha || '').toLowerCase())
    ? String(headSha).toLowerCase()
    : await resolveReconcileHeadSha({ repo, triggerRunId, headSha, token, fetchImpl });
  if (!SHA_RE.test(expected)) throw new Error('--head-sha must be a 40-character lowercase hex SHA');

  const triggerJobs = await ghPaginate(
    `/repos/${repo}/actions/runs/${triggerRunId}/jobs`,
    (body) => (body && Array.isArray(body.jobs) ? body.jobs : []),
    { token, maxPages: 3, fetchImpl },
  );

  if (!advisoryJobSucceeded(triggerJobs)) {
    audit.emit({
      task: 'ai-review-reconcile.rerun-waiting',
      inputs: [`repo=${repo}`, `trigger_run=${triggerRunId}`, `head=${expected.slice(0, 12)}`],
      actions: ['skipped: triggering run did not complete AI Review (advisory) with success'],
      risks: [],
      result: 'noop:advisory-not-success',
    });
    return { rerun: [], skipped: true, reason: 'triggering run did not succeed on AI Review (advisory)' };
  }

  const prRuns = await ghPaginate(
    `/repos/${repo}/actions/workflows/${workflowId}/runs?head_sha=${expected}&event=pull_request`,
    (body) => (body && Array.isArray(body.workflow_runs) ? body.workflow_runs : []),
    { token, maxPages: 5, fetchImpl },
  );

  const toRerun = selectPullRequestRunsToRerun(prRuns, expected);
  const rerun = [];
  const risks = [];

  for (const runId of toRerun) {
    if (dryRun) {
      rerun.push(runId);
      continue;
    }
    try {
      await ghRequest(`/repos/${repo}/actions/runs/${runId}/rerun`, {
        token,
        method: 'POST',
        fetchImpl,
      });
      rerun.push(runId);
    } catch (err) {
      risks.push(`rerun ${runId} failed: ${sanitizeCommentField(err.message, 160)}`);
    }
  }

  const record = {
    task: 'ai-review-reconcile.rerun-waiting',
    inputs: [`repo=${repo}`, `trigger_run=${triggerRunId}`, `workflow=${workflowId}`, `head=${expected.slice(0, 12)}`],
    actions: rerun.length
      ? rerun.map((id) => `${dryRun ? 'would-rerun' : 're-triggered'} pull_request run ${id}`)
      : ['no failed pull_request runs to reconcile'],
    risks,
    result: risks.length ? 'partial-error' : (rerun.length ? `retriggered:${rerun.length}` : 'noop:none-failed'),
  };
  if (risks.length) audit.warn(record);
  else audit.emit(record);

  if (risks.length && rerun.length === 0) {
    throw new Error(risks.join('; '));
  }

  return { rerun, skipped: false, risks };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const [cmd, ...rest] = argv;
  if (cmd !== 'check-pr' && cmd !== 'rerun-waiting') {
    throw new Error(`expected subcommand 'check-pr' or 'rerun-waiting', got '${cmd || ''}'`);
  }
  const args = {
    cmd,
    repo: '',
    pr: '',
    headSha: '',
    outResult: '',
    outHalt: '',
    triggerRunId: '',
    workflowId: '',
    dryRun: false,
  };
  const flags = {
    '--repo': 'repo',
    '--pr': 'pr',
    '--head-sha': 'headSha',
    '--out-result': 'outResult',
    '--out-halt': 'outHalt',
    '--trigger-run-id': 'triggerRunId',
    '--workflow-id': 'workflowId',
  };
  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i] === '--dry-run') {
      args.dryRun = true;
      continue;
    }
    const key = flags[rest[i]];
    if (!key) throw new Error(`unknown argument: ${rest[i]}`);
    args[key] = rest[i + 1] || '';
    i += 1;
  }
  return args;
}

async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '';
  if (args.cmd === 'check-pr') {
    const out = await checkPr({
      repo: args.repo,
      pr: args.pr,
      headSha: args.headSha,
      outResult: args.outResult,
      outHalt: args.outHalt,
      token,
    });
    process.stdout.write(`${JSON.stringify(out)}\n`);
    return out.reconciled ? 0 : 1;
  }
  const out = await rerunWaiting({
    repo: args.repo,
    triggerRunId: args.triggerRunId,
    workflowId: args.workflowId,
    headSha: args.headSha,
    dryRun: args.dryRun,
    token,
  });
  process.stdout.write(`${JSON.stringify(out)}\n`);
  return 0;
}

module.exports = {
  TRUSTED_REVIEWER_LOGINS,
  RESULT_MARKER_PREFIX,
  HALT_MARKER_PREFIX,
  ADVISORY_JOB_RE,
  GATE_JOB_RE,
  REVIEW_WORKFLOW_PATH_RE,
  sanitizeCommentField,
  formatResultMarker,
  formatHaltMarker,
  isTrustedReviewerLogin,
  extractCommentReconciliation,
  advisoryJobSucceeded,
  extractWorkflowRunReconciliation,
  extractDispatchReviewTarget,
  selectPullRequestRunsToRerun,
  checkPr,
  rerunWaiting,
  parseArgs,
  main,
};

if (require.main === module) {
  main().then((code) => process.exit(code)).catch((err) => {
    process.stderr.write(`✖ ${sanitizeCommentField(err && err.message, 300)}\n`);
    process.exit(2);
  });
}
