'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const {
    TRUSTED_REVIEWER_LOGINS,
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
} = require('../scripts/ai-review-reconcile.js');
const { buildGateResult, evaluateGateChecks } = require('../scripts/review-gate-checks.js');
const { CARVE_OUT, detectCarveOut, renderComment } = require('../scripts/review-pr.js');

const root = path.join(__dirname, '..');
const HEAD = 'd9359b572576b7ade3cb7db10804d8af529c1c8c';
const OTHER = '1111111111111111111111111111111111111111';

const allPassGates = () => ({
    premise: { verdict: 'pass' },
    framing: { verdict: 'pass' },
    code: { verdict: 'pass' },
    compliance: { verdict: 'pass' },
});

function jsonResponse(body, status = 200) {
    return {
        ok: status >= 200 && status < 300,
        status,
        text: async () => (body == null ? '' : JSON.stringify(body)),
        json: async () => body,
    };
}

test('isTrustedReviewerLogin enforces exact allowlist and rejects spoofing and github-actions[bot]', () => {
    assert.deepEqual(TRUSTED_REVIEWER_LOGINS, ['noemi-reviewer-bot[bot]', 'noemi-reviewer']);
    assert.equal(isTrustedReviewerLogin('noemi-reviewer-bot[bot]'), true);
    assert.equal(isTrustedReviewerLogin('NOEMI-REVIEWER-BOT[BOT]'), true);
    assert.equal(isTrustedReviewerLogin('noemi-reviewer'), true);

    for (const bad of [
        '',
        null,
        undefined,
        'github-actions[bot]',
        'noemi-agent',
        'fake-noemi-reviewer-bot[bot]',
        'noemi-reviewer-bot',
        'noemi-reviewer-extra',
        'WSwarm',
    ]) {
        assert.equal(isTrustedReviewerLogin(bad), false, String(bad));
    }
});

test('formatResultMarker and formatHaltMarker validate SHA, reject dry-run, and sanitize comment breakout', () => {
    const result = buildGateResult({ gates: allPassGates(), headSha: HEAD, dryRun: false });
    const marker = formatResultMarker(result);
    assert.match(marker, /^<!-- noemi-review-result:\{.*\} -->$/);
    assert.equal(formatResultMarker({ ...result, dry_run: true }), '');
    assert.equal(formatResultMarker({ ...result, head_sha: 'not-a-sha' }), '');

    const halt = formatHaltMarker({ headSha: HEAD, reason: 'carve-out: a-->b\nline2' });
    assert.match(halt, /^<!-- noemi-review-halt:\{.*\} -->$/);
    assert.doesNotMatch(halt.slice(5, -4), /-->/);
    assert.doesNotMatch(halt, /[\r\n]/);
    assert.equal(formatHaltMarker({ headSha: 'abc', reason: 'x' }), '');
});

test('renderComment appends SHA-bound result marker only when head_sha is valid and not dry_run', () => {
    const base = {
        model: 'google/gemini-3.1-pro-preview',
        reviewed_at: '2026-12-27T01:14:14.719Z',
        gates: allPassGates(),
        findings: [],
        recommendation: 'pass',
    };
    const withoutSha = renderComment(base);
    assert.doesNotMatch(withoutSha, /noemi-review-result:/);

    const dryRun = renderComment({ ...base, head_sha: HEAD, dry_run: true });
    assert.doesNotMatch(dryRun, /noemi-review-result:/);

    const live = renderComment({ ...base, head_sha: HEAD, dry_run: false });
    assert.match(live, /noemi-review-result:/);
    const extracted = extractCommentReconciliation(
        [{ user: { login: 'noemi-reviewer-bot[bot]' }, body: live }],
        HEAD,
    );
    assert.equal(extracted.found, true);
    assert.equal(extracted.kind, 'result');
    assert.deepEqual(extracted.result.gates, {
        premise: 'pass',
        framing: 'pass',
        code: 'pass',
        compliance: 'pass',
    });
});

test('extractCommentReconciliation rejects untrusted authors, wrong SHA, dry-run, and bad schema; picks latest valid match', () => {
    const passMarker = formatResultMarker(buildGateResult({ gates: allPassGates(), headSha: HEAD }));
    const failMarker = formatResultMarker(buildGateResult({
        gates: { ...allPassGates(), code: { verdict: 'fail' } },
        headSha: HEAD,
    }));
    const otherShaMarker = formatResultMarker(buildGateResult({ gates: allPassGates(), headSha: OTHER }));
    const haltMarker = formatHaltMarker({ headSha: HEAD, reason: 'carve-out: .github/workflows/ai-review.yml' });

    // Untrusted author attempting to spoof a passing review is ignored.
    assert.deepEqual(
        extractCommentReconciliation([
            { user: { login: 'attacker' }, body: passMarker },
            { user: { login: 'github-actions[bot]' }, body: passMarker },
            { user: { login: 'noemi-agent' }, body: passMarker },
        ], HEAD),
        { found: false },
    );

    // Review for another commit never satisfies HEAD.
    assert.deepEqual(
        extractCommentReconciliation([
            { user: { login: 'noemi-reviewer-bot[bot]' }, body: otherShaMarker },
        ], HEAD),
        { found: false },
    );

    // Dry-run and wrong-schema markers are rejected.
    assert.deepEqual(
        extractCommentReconciliation([
            {
                user: { login: 'noemi-reviewer-bot[bot]' },
                body: `<!-- noemi-review-result:{"schema":1,"head_sha":"${HEAD}","dry_run":true,"gates":{"premise":"pass","framing":"pass","code":"pass","compliance":"pass"}} -->`,
            },
            {
                user: { login: 'noemi-reviewer-bot[bot]' },
                body: `<!-- noemi-review-result:{"schema":2,"head_sha":"${HEAD}","dry_run":false,"gates":{"premise":"pass","framing":"pass","code":"pass","compliance":"pass"}} -->`,
            },
        ], HEAD),
        { found: false },
    );

    // Latest trusted comment for HEAD wins (fail -> pass after re-review).
    const upgraded = extractCommentReconciliation([
        { user: { login: 'noemi-reviewer-bot[bot]' }, body: failMarker },
        { user: { login: 'noemi-reviewer-bot[bot]' }, body: passMarker },
    ], HEAD);
    assert.equal(upgraded.found, true);
    assert.equal(upgraded.kind, 'result');
    assert.equal(upgraded.result.gates.code, 'pass');

    // Halt marker reconciles advisory as halted (all per-gate checks stay non-pass).
    const halted = extractCommentReconciliation([
        { user: { login: 'noemi-reviewer-bot[bot]' }, body: haltMarker },
    ], HEAD);
    assert.equal(halted.found, true);
    assert.equal(halted.kind, 'halt');
    assert.match(halted.haltReason, /carve-out/);
    const gateChecks = evaluateGateChecks({
        result: null,
        expectedHeadSha: HEAD,
        haltReason: halted.haltReason,
        outcome: 'success',
    });
    assert.ok(Object.values(gateChecks).every((c) => c.ok === false));
});

test('extractWorkflowRunReconciliation accepts only completed pull_request_target ai-review runs with passing advisory', () => {
    const runs = [
        // Must ignore pull_request runs even if advisory succeeded (untrusted PR YAML).
        { id: 300, event: 'pull_request', path: '.github/workflows/ai-review.yml', status: 'completed', head_sha: HEAD },
        // Must ignore other workflow files.
        { id: 290, event: 'pull_request_target', path: '.github/workflows/other.yml', status: 'completed', head_sha: HEAD },
        // Must ignore pull_request_target where advisory was skipped (e.g. synchronize/unrelated label).
        { id: 280, event: 'pull_request_target', path: '.github/workflows/ai-review.yml', status: 'completed', head_sha: HEAD },
        // Older failing code gate run on HEAD.
        { id: 200, event: 'pull_request_target', path: '.github/workflows/ai-review.yml', status: 'completed', head_sha: HEAD },
        // Latest passing run on HEAD (fleet caller prefix supported too).
        { id: 250, event: 'pull_request_target', path: '.github/workflows/ai-review.yml', status: 'completed', head_sha: HEAD },
        // Different SHA must be ignored.
        { id: 400, event: 'pull_request_target', path: '.github/workflows/ai-review.yml', status: 'completed', head_sha: OTHER },
    ];
    const jobsByRunId = new Map([
        [300, [{ name: 'AI Review (advisory)', status: 'completed', conclusion: 'success' }]],
        [290, [{ name: 'AI Review (advisory)', status: 'completed', conclusion: 'success' }]],
        [280, [
            { name: 'AI Review (advisory)', status: 'completed', conclusion: 'skipped' },
            { name: 'AI Review (premise)', status: 'completed', conclusion: 'failure' },
        ]],
        [200, [
            { name: 'AI Review (advisory)', status: 'completed', conclusion: 'success' },
            { name: 'AI Review (premise)', status: 'completed', conclusion: 'success' },
            { name: 'AI Review (framing)', status: 'completed', conclusion: 'success' },
            { name: 'AI Review (code)', status: 'completed', conclusion: 'failure' },
            { name: 'AI Review (compliance)', status: 'completed', conclusion: 'failure' },
        ]],
        [250, [
            { name: 'review / AI Review (advisory)', status: 'completed', conclusion: 'success' },
            { name: 'review / AI Review (premise)', status: 'completed', conclusion: 'success' },
            { name: 'review / AI Review (framing)', status: 'completed', conclusion: 'success' },
            { name: 'review / AI Review (code)', status: 'completed', conclusion: 'success' },
            { name: 'review / AI Review (compliance)', status: 'completed', conclusion: 'failure' },
        ]],
        [400, [{ name: 'AI Review (advisory)', status: 'completed', conclusion: 'success' }]],
    ]);

    const matched = extractWorkflowRunReconciliation(runs, jobsByRunId, HEAD);
    assert.equal(matched.found, true);
    assert.equal(matched.source, 'pull_request_target-run:250');
    assert.deepEqual(matched.result.gates, {
        premise: 'pass',
        framing: 'pass',
        code: 'pass',
        compliance: 'fail',
    });

    // When only skipped/failed advisory runs exist, fail closed.
    const none = extractWorkflowRunReconciliation([runs[0], runs[1], runs[2], runs[5]], jobsByRunId, HEAD);
    assert.deepEqual(none, { found: false });
});

test('extractDispatchReviewTarget reads the workflow_dispatch PR head marker', () => {
    assert.deepEqual(
        extractDispatchReviewTarget('noise\nNOEMI_REVIEW_PR=836 HEAD=d9359b572576b7ade3cb7db10804d8af529c1c8c\n'),
        { pr: '836', headSha: HEAD },
    );
    assert.equal(extractDispatchReviewTarget('no marker here'), null);
});

test('advisoryJobSucceeded and selectPullRequestRunsToRerun enforce strict filters', () => {
    assert.equal(advisoryJobSucceeded([{ name: 'AI Review (advisory)', status: 'completed', conclusion: 'success' }]), true);
    assert.equal(advisoryJobSucceeded([{ name: 'review / AI Review (advisory)', status: 'completed', conclusion: 'success' }]), true);
    assert.equal(advisoryJobSucceeded([{ name: 'AI Review (advisory)', status: 'completed', conclusion: 'skipped' }]), false);
    assert.equal(advisoryJobSucceeded([{ name: 'AI Review (advisory)', status: 'in_progress', conclusion: null }]), false);

    const ids = selectPullRequestRunsToRerun([
        { id: 10, event: 'pull_request', status: 'completed', conclusion: 'failure', head_sha: HEAD },
        { id: 11, event: 'pull_request', status: 'completed', conclusion: 'cancelled', head_sha: HEAD },
        { id: 12, event: 'pull_request', status: 'completed', conclusion: 'success', head_sha: HEAD },
        { id: 13, event: 'pull_request', status: 'in_progress', conclusion: null, head_sha: HEAD },
        { id: 14, event: 'pull_request_target', status: 'completed', conclusion: 'failure', head_sha: HEAD },
        { id: 15, event: 'pull_request', status: 'completed', conclusion: 'failure', head_sha: OTHER },
    ], HEAD);
    assert.deepEqual(ids, [11, 10]);
});

test('checkPr reconciles from reviewer comment (Path A), falls back to unauthenticated Path B on 403, and fails closed when absent', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reconcile-test-'));
    const outResult = path.join(dir, 'result.json');
    const outHalt = path.join(dir, 'halt');
    const passMarker = formatResultMarker(buildGateResult({ gates: allPassGates(), headSha: HEAD }));

    // Path A: reviewer comment succeeds with zero workflow-run calls.
    const a = await checkPr({
        repo: 'project-noemi/agents',
        pr: '907',
        headSha: HEAD,
        outResult,
        outHalt,
        token: 'tok',
        fetchImpl: async (url) => {
            assert.match(url, /\/issues\/907\/comments/);
            return jsonResponse([{ user: { login: 'noemi-reviewer-bot[bot]' }, body: `ok\n\n${passMarker}` }]);
        },
    });
    assert.equal(a.reconciled, true);
    assert.equal(a.source, 'reviewer-comment');
    assert.equal(JSON.parse(fs.readFileSync(outResult, 'utf8')).gates.code, 'pass');

    // Path B: no comment marker, token gets 403 on actions API, unauthenticated fallback succeeds.
    fs.rmSync(outResult, { force: true });
    let unauthCalls = 0;
    const b = await checkPr({
        repo: 'project-noemi/agents',
        pr: '907',
        headSha: HEAD,
        outResult,
        outHalt,
        token: 'tok',
        fetchImpl: async (url, init) => {
            if (url.includes('/issues/907/comments')) return jsonResponse([]);
            if (init && init.headers && init.headers.Authorization) return jsonResponse({ message: 'Forbidden' }, 403);
            unauthCalls += 1;
            if (url.includes('/actions/runs?')) {
                return jsonResponse({
                    workflow_runs: [{
                        id: 52036465545,
                        event: 'pull_request_target',
                        path: '.github/workflows/ai-review.yml',
                        status: 'completed',
                        head_sha: HEAD,
                    }],
                });
            }
            if (url.includes('/actions/runs/52036465545/jobs')) {
                return jsonResponse({
                    jobs: [
                        { name: 'AI Review (advisory)', status: 'completed', conclusion: 'success' },
                        { name: 'AI Review (premise)', status: 'completed', conclusion: 'success' },
                        { name: 'AI Review (framing)', status: 'completed', conclusion: 'success' },
                        { name: 'AI Review (code)', status: 'completed', conclusion: 'success' },
                        { name: 'AI Review (compliance)', status: 'completed', conclusion: 'success' },
                    ],
                });
            }
            throw new Error(`unexpected url: ${url}`);
        },
    });
    assert.equal(b.reconciled, true);
    assert.equal(b.source, 'pull_request_target-run:52036465545');
    assert.equal(unauthCalls, 2);
    assert.equal(JSON.parse(fs.readFileSync(outResult, 'utf8')).gates.compliance, 'pass');

    // Absent review: fails closed.
    const c = await checkPr({
        repo: 'project-noemi/agents',
        pr: '907',
        headSha: HEAD,
        outResult,
        outHalt,
        token: 'tok',
        fetchImpl: async (url) => {
            if (url.includes('/comments')) return jsonResponse([]);
            return jsonResponse({ workflow_runs: [] });
        },
    });
    assert.equal(c.reconciled, false);
});

test('rerunWaiting skips when advisory did not succeed, and re-runs failed pull_request runs when advisory succeeded', async () => {
    const skipped = await rerunWaiting({
        repo: 'project-noemi/agents',
        triggerRunId: '51933557164',
        workflowId: '999',
        headSha: HEAD,
        token: 'tok',
        fetchImpl: async (url) => {
            if (url.includes('/actions/runs/51933557164/jobs')) {
                return jsonResponse({
                    jobs: [{ name: 'AI Review (advisory)', status: 'completed', conclusion: 'skipped' }],
                });
            }
            if (url.includes('/actions/runs/51933557164')) {
                return jsonResponse({ event: 'pull_request_target', head_sha: HEAD });
            }
            throw new Error(`unexpected call: ${url}`);
        },
    });
    assert.equal(skipped.skipped, true);
    assert.deepEqual(skipped.rerun, []);

    const posted = [];
    const triggered = await rerunWaiting({
        repo: 'project-noemi/agents',
        triggerRunId: '52036465545',
        workflowId: '999',
        headSha: HEAD,
        token: 'tok',
        fetchImpl: async (url, init) => {
            if (url.includes('/actions/runs/52036465545/jobs')) {
                return jsonResponse({
                    jobs: [{ name: 'AI Review (advisory)', status: 'completed', conclusion: 'success' }],
                });
            }
            if (url.includes('/actions/runs/52036465545')) {
                return jsonResponse({ event: 'pull_request_target', head_sha: HEAD });
            }
            if (url.includes('/actions/workflows/999/runs')) {
                return jsonResponse({
                    workflow_runs: [
                        { id: 51933561333, event: 'pull_request', status: 'completed', conclusion: 'failure', head_sha: HEAD },
                        { id: 51933561334, event: 'pull_request', status: 'completed', conclusion: 'success', head_sha: HEAD },
                    ],
                });
            }
            if (init && init.method === 'POST' && url.endsWith('/actions/runs/51933561333/rerun')) {
                posted.push(url);
                return jsonResponse(null, 201);
            }
            throw new Error(`unexpected call: ${init && init.method} ${url}`);
        },
    });
    assert.equal(triggered.skipped, false);
    assert.deepEqual(triggered.rerun, [51933561333]);
    assert.equal(posted.length, 1);
});

test('parseArgs rejects unknown subcommands and flags', () => {
    assert.throws(() => parseArgs(['nope']), /expected subcommand/);
    assert.throws(() => parseArgs(['check-pr', '--bogus', '1']), /unknown argument/);
});

test('reconciler script and workflow are in the governance carve-out and wired cleanly', () => {
    assert.ok(CARVE_OUT.includes('scripts/ai-review-reconcile.js'));
    assert.ok(CARVE_OUT.includes('.github/workflows/ai-review-reconcile.yml'));
    assert.deepEqual(
        detectCarveOut(['scripts/ai-review-reconcile.js', '.github/workflows/ai-review-reconcile.yml']),
        ['scripts/ai-review-reconcile.js', '.github/workflows/ai-review-reconcile.yml'],
    );

    const yml = fs.readFileSync(path.join(root, '.github/workflows/ai-review.yml'), 'utf8');
    // ai-review.yml permissions stay unchanged so existing @main fleet callers never fail startup.
    const perms = yml.slice(yml.indexOf('\npermissions:'), yml.indexOf('\nconcurrency:'));
    assert.doesNotMatch(perms, /actions:/);
    assert.doesNotMatch(perms, /checks:/);
    assert.match(yml, /name: Reconcile existing AI review or wait/);
    assert.match(yml, /scripts\/ai-review-reconcile\.js check-pr/);

    // Gate jobs skip on skipped pull_request_target runs (fixes spurious failures on sync / unrelated labels),
    // while never skipping pull_request runs.
    const gate = yml.slice(yml.indexOf('\n  gate:'), yml.indexOf('\n  all-gates:'));
    const allGates = yml.slice(yml.indexOf('\n  all-gates:'));
    assert.match(gate, /if: always\(\) && !\(github\.event_name == 'pull_request_target' && needs\.advisory\.result == 'skipped'\)/);
    assert.match(allGates, /if: always\(\) && !\(github\.event_name == 'pull_request_target' && needs\.advisory\.result == 'skipped'\)/);

    const reconcileWf = fs.readFileSync(path.join(root, '.github/workflows/ai-review-reconcile.yml'), 'utf8');
    const reconcileTpl = fs.readFileSync(path.join(root, 'templates/ci/ai-review-reconcile.yml'), 'utf8');
    for (const wf of [reconcileWf, reconcileTpl]) {
        assert.match(wf, /workflow_run:/);
        assert.match(wf, /workflows: \["AI Review \(advisory\)"\]/);
        assert.match(wf, /actions: write/);
        assert.match(wf, /github\.event\.workflow_run\.event == 'pull_request_target'/);
        assert.match(wf, /github\.event\.workflow_run\.event == 'workflow_dispatch'/);
        assert.match(wf, /scripts\/ai-review-reconcile\.js rerun-waiting/);
    }
    assert.match(reconcileTpl, /repository: project-noemi\/agents/);
});
