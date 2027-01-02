const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
    STAGE_GATES, stageCheckKey, isStageCheckName, evaluateStageGate, parseArgs, main,
} = require('../scripts/ai-review-stage-gate.js');

// An automatic merge may proceed only when the per-stage AI review checks for
// the head commit say all four gates passed. Everything else fails closed.

const actions = { slug: 'github-actions' };
let nextId = 1;
const run = (name, conclusion, extra = {}) => ({
    id: nextId++, name, status: conclusion === null ? 'in_progress' : 'completed', conclusion, app: actions, ...extra,
});
const allFour = (conclusion = 'success', prefix = '') => STAGE_GATES.map((g) => run(`${prefix}AI Review (${g})`, conclusion));

test('check names: bare and caller-prefixed per-stage names match; others do not', () => {
    assert.equal(stageCheckKey('AI Review (premise)'), 'premise');
    assert.equal(stageCheckKey('review / AI Review (all gates)'), 'all gates');
    assert.equal(stageCheckKey('AI Review / AI Review (compliance)'), 'compliance');
    for (const name of ['AI Review (advisory)', 'AI Review (fork notice)', 'AI Review (result)', 'AI Review (Premise)', 'AI Review (premise) ', 'xAI Review (code)', 'Cross-Model PR Review']) {
        assert.equal(isStageCheckName(name), false, name);
    }
});

test('all gates success (with four passing stages) is a pass', () => {
    const r = evaluateStageGate([...allFour(), run('AI Review (all gates)', 'success'), run('AI Review (advisory)', 'success')]);
    assert.equal(r.state, 'pass');
    assert.equal(r.pass, true);
});

test('all four stage checks success without the overall check is a pass; under a caller prefix too', () => {
    assert.equal(evaluateStageGate(allFour()).state, 'pass');
    assert.equal(evaluateStageGate([...allFour('success', 'review / '), run('review / AI Review (all gates)', 'success')]).state, 'pass');
});

test('any non-success conclusion fails closed', () => {
    for (const c of ['failure', 'cancelled', 'timed_out', 'skipped', 'neutral', 'action_required', 'stale', '']) {
        const runs = [...allFour(), run('AI Review (all gates)', 'success')];
        runs[2] = run('AI Review (code)', c);
        const r = evaluateStageGate(runs);
        assert.equal(r.state, 'fail', c);
        assert.equal(r.pass, false, c);
        assert.match(r.reason, /AI Review \(code\)=/);
    }
});

test('a halted review (all gate checks failed, advisory green) is not a pass', () => {
    const r = evaluateStageGate([run('AI Review (advisory)', 'success'), ...allFour('failure'), run('AI Review (all gates)', 'failure')]);
    assert.equal(r.state, 'fail');
});

test('running checks are pending; no checks or a partial set is missing', () => {
    assert.equal(evaluateStageGate([...allFour(), run('AI Review (all gates)', null)]).state, 'pending');
    assert.equal(evaluateStageGate([]).state, 'missing');
    assert.equal(evaluateStageGate([run('AI Review (advisory)', 'success')]).state, 'missing');
    assert.equal(evaluateStageGate(allFour().slice(0, 3)).state, 'missing');
    assert.equal(evaluateStageGate(null).state, 'missing');
});

test('the latest run of a check wins (re-runs), in both directions', () => {
    const failedThenPassed = [run('AI Review (all gates)', 'failure'), ...allFour(), run('AI Review (all gates)', 'success')];
    assert.equal(evaluateStageGate(failedThenPassed).state, 'pass');
    const passedThenFailed = [...allFour(), run('AI Review (all gates)', 'success'), run('AI Review (all gates)', 'failure')];
    assert.equal(evaluateStageGate(passedThenFailed).state, 'fail');
});

test('look-alike checks from another app are ignored, so they cannot open the gate', () => {
    const spoof = [...STAGE_GATES, 'all gates'].map((g) => run(`AI Review (${g})`, 'success', { app: { slug: 'some-other-app' } }));
    assert.equal(evaluateStageGate(spoof).state, 'missing');
    assert.equal(evaluateStageGate([...spoof, run('AI Review (all gates)', 'failure')]).state, 'fail');
});

// --- Waiting is not a verdict (Decision [2026-12-27-0002]) ---

const suite = (id, advisory, gates, allGates = gates) => {
    const extra = { check_suite: { id } };
    const runs = [run('AI Review (advisory)', advisory, extra)];
    if (gates !== undefined) runs.push(...STAGE_GATES.map((g) => run(`AI Review (${g})`, gates, extra)));
    if (allGates !== undefined) runs.push(run('AI Review (all gates)', allGates, extra));
    return runs;
};

test('"Waiting for AI review" failures are pending, never a verdict and never a pass', () => {
    const r = evaluateStageGate(suite(1, 'failure', 'failure'));
    assert.equal(r.state, 'pending');
    assert.equal(r.pass, false);
    assert.match(r.reason, /no AI review has completed.*AI Review \(code\)=failure/);
    assert.equal(evaluateStageGate([...suite(1, 'failure', 'failure'), ...suite(2, null)]).state, 'pending');
});

test('a completed review that failed or halted is final at once, beside waiting checks too', () => {
    assert.equal(evaluateStageGate(suite(1, 'success', 'failure')).state, 'fail');
    assert.equal(evaluateStageGate([...suite(1, 'failure', 'failure'), ...suite(2, 'success', 'failure')]).state, 'fail');
});

test('a halt stays final when a later waiting run replaces its checks (PR #949)', () => {
    const halt = suite(1, 'success', 'failure');
    const rerunning = suite(2, null);
    assert.equal(evaluateStageGate([...halt, ...rerunning]).state, 'pending');
    assert.equal(evaluateStageGate([...halt, ...suite(2, 'failure', 'failure')]).state, 'fail');
});

test('a newer waiting run after a pass is a wait, not a pass', () => {
    const r = evaluateStageGate([...suite(1, 'success', 'success'), ...suite(2, 'failure', 'failure')]);
    assert.equal(r.state, 'pending');
    assert.equal(r.pass, false);
    assert.match(r.reason, /a newer run is waiting/);
});

test('one real failure is final even when the other failures are only waiting', () => {
    const review = [run('AI Review (advisory)', 'success', { check_suite: { id: 1 } }), run('AI Review (all gates)', 'failure', { check_suite: { id: 1 } })];
    const waiting = suite(2, 'failure', 'failure', null).filter((r) => r.name !== 'AI Review (all gates)');
    assert.equal(evaluateStageGate([...waiting, ...review]).state, 'fail');
});

test('a re-run attempt is unsettled until its own "all gates" reports', () => {
    const old = suite(1, 'success', 'failure');
    const rerun = run('AI Review (advisory)', 'success', { check_suite: { id: 1 } });
    assert.equal(evaluateStageGate([...old, rerun]).state, 'pending');
});

test('an advisory look-alike from another app cannot turn a failure into a wait', () => {
    const fake = run('AI Review (advisory)', null, { check_suite: { id: 9 }, app: { slug: 'some-other-app' } });
    assert.equal(evaluateStageGate([...suite(1, 'success', 'failure'), fake]).state, 'fail');
});

test('caller-prefixed checks are classified the same way', () => {
    const prefixed = (runs) => runs.map((r) => ({ ...r, name: `review / ${r.name}` }));
    assert.equal(evaluateStageGate(prefixed(suite(1, 'failure', 'failure'))).state, 'pending');
    assert.equal(evaluateStageGate(prefixed(suite(1, 'success', 'failure'))).state, 'fail');
});

test('replay of PR #907: every moment is a wait until the review passes', () => {
    // Real check runs for head 411bbac8d570: [id, suite, name, conclusion, created/started, completed] in seconds after 18:50:00Z.
    const W = 141016513428;
    const R = 141016578387;
    const rows = [
        [161275211657, W, 'advisory', 'failure', 59, 68],
        [161275283250, R, 'advisory', 'success', 71, 118],
        [161275307254, W, 'code', 'failure', 75, 78],
        [161275307260, W, 'premise', 'failure', 74, 77],
        [161275307289, W, 'compliance', 'failure', 74, 77],
        [161275307334, W, 'framing', 'failure', 74, 79],
        [161275374497, W, 'all gates', 'failure', 86, 88],
        [161275629840, R, 'compliance', 'success', 126, 130],
        [161275629853, R, 'code', 'success', 125, 129],
        [161275629869, R, 'premise', 'success', 125, 129],
        [161275629894, R, 'framing', 'success', 124, 127],
        [161275704560, R, 'all gates', 'success', 137, 140],
    ];
    for (let t = 59; t <= 145; t += 1) {
        const visible = rows.filter((r) => r[4] <= t).map(([id, suiteId, name, conclusion, , done]) => ({
            id, name: `AI Review (${name})`, app: actions, check_suite: { id: suiteId },
            status: t >= done ? 'completed' : 'in_progress', conclusion: t >= done ? conclusion : null,
        }));
        const { state } = evaluateStageGate(visible);
        if (t >= 140) assert.equal(state, 'pass', `t=${t}`);
        else assert.ok(['pending', 'missing'].includes(state), `t=${t}: ${state}`);
    }
});

test('main: waits through waiting checks, then exits 0 on the pass; exits 1 if no review arrives', async () => {
    const head = 'e'.repeat(40);
    let polls = 0;
    const waiting = suite(1, 'failure', 'failure');
    const passed = [...waiting, ...suite(2, 'success', 'success')];
    // No real sleep: withFetch captures stdout, and the test runner writes to it while a timer is pending.
    const savedSetTimeout = global.setTimeout;
    global.setTimeout = (fn) => queueMicrotask(fn);
    let ok;
    try {
        ok = await withFetch(() => { polls += 1; return { check_runs: polls === 1 ? waiting : passed }; },
            () => main(['--repo', 'o/r', '--sha', head, '--wait-seconds', '60', '--interval-seconds', '1']));
    } finally {
        global.setTimeout = savedSetTimeout;
    }
    assert.equal(polls, 2);
    assert.equal(ok.code, 0);
    const none = await withFetch(() => ({ check_runs: waiting }), () => main(['--repo', 'o/r', '--sha', head]));
    assert.equal(none.code, 1);
    assert.equal(none.out.state, 'pending');
});

test('parseArgs validates input and rejects unknown flags', () => {
    assert.deepEqual(parseArgs(['--repo', 'o/r', '--pr', '12', '--wait-seconds', '60']),
        { repo: 'o/r', pr: '12', sha: '', waitSeconds: 60, intervalSeconds: 30 });
    assert.throws(() => parseArgs(['--repo', 'o/r']), /exactly one of --pr or --sha/);
    assert.throws(() => parseArgs(['--repo', 'o/r', '--pr', '1', '--sha', 'a'.repeat(40)]), /exactly one/);
    assert.throws(() => parseArgs(['--repo', 'o/r', '--sha', 'abc']), /40-character/);
    assert.throws(() => parseArgs(['--repo', 'bad', '--pr', '1']), /owner\/name/);
    assert.throws(() => parseArgs(['--repo', 'o/r', '--pr', '1', '--merge']), /unknown argument/);
});

async function withFetch(responder, fn) {
    const savedFetch = global.fetch;
    const savedToken = process.env.GH_TOKEN;
    const savedWrite = process.stdout.write;
    const out = [];
    process.env.GH_TOKEN = 'test-token';
    global.fetch = async (url) => {
        const body = responder(String(url));
        return { ok: true, status: 200, json: async () => body };
    };
    process.stdout.write = (chunk) => { out.push(String(chunk)); return true; };
    try {
        const code = await fn();
        return { code, out: JSON.parse(out.join('').trim()) };
    } finally {
        process.stdout.write = savedWrite;
        global.fetch = savedFetch;
        if (savedToken === undefined) delete process.env.GH_TOKEN; else process.env.GH_TOKEN = savedToken;
    }
}

test('main: exit 0 only on pass, judged on the PR head commit', async () => {
    const head = 'd'.repeat(40);
    const seen = [];
    const pass = await withFetch((url) => {
        seen.push(url);
        if (url.endsWith('/pulls/7')) return { head: { sha: head } };
        return { check_runs: [...allFour(), run('AI Review (all gates)', 'success')] };
    }, () => main(['--repo', 'o/r', '--pr', '7']));
    assert.equal(pass.code, 0);
    assert.equal(pass.out.sha, head);
    assert.ok(seen.some((u) => u.includes(`/commits/${head}/check-runs`)));

    const fail = await withFetch((url) => (url.endsWith('/pulls/7')
        ? { head: { sha: head } }
        : { check_runs: [run('AI Review (advisory)', 'success'), ...allFour('failure')] }), () => main(['--repo', 'o/r', '--pr', '7']));
    assert.equal(fail.code, 1);
    assert.equal(fail.out.pass, false);

    const missing = await withFetch(() => ({ check_runs: [] }), () => main(['--repo', 'o/r', '--sha', head]));
    assert.equal(missing.code, 1);
    assert.equal(missing.out.state, 'missing');
});

test('release workflow gates the promotion merge on the stage gate and fails closed', () => {
    const yml = fs.readFileSync(path.join(__dirname, '..', '.github/workflows/release.yml'), 'utf8');
    const promote = yml.slice(yml.indexOf('- name: Open promotion PR'), yml.indexOf('STEP 3b'));
    // The gate script comes from develop (the same line as this workflow), and its absence fails closed.
    assert.match(promote, /git show origin\/develop:scripts\/ai-review-stage-gate\.js/);
    assert.match(promote, /node "\$GATE_JS" --repo "\$GITHUB_REPOSITORY" --pr "\$PR_NUM"/);
    // The merge is bound to the head commit the gate judged.
    const mergeLines = promote.split('\n').filter((l) => /gh pr merge "\$PR_NUM"/.test(l) && !/--disable-auto/.test(l));
    assert.ok(mergeLines.length > 0);
    for (const l of mergeLines) assert.match(l, /--match-head-commit "\$GATE_SHA"/, l);
    // Every merge call comes after the gate.
    assert.ok(promote.indexOf('node "$GATE_JS"') < promote.indexOf('gh pr merge "$PR_NUM" --repo "$GITHUB_REPOSITORY" --merge'));
    // Not met: disarm any earlier auto-merge, leave the PR open, say why.
    assert.match(promote, /--disable-auto/);
    assert.match(promote, /gh pr comment "\$PR_NUM"/);
    assert.doesNotMatch(promote, /gh pr close/);
    // The schedule is unchanged.
    assert.match(yml, /- cron: "0 6 \* \* \*"/);
});

test('fleet gated-merge template runs the gate before any merge', () => {
    const tpl = fs.readFileSync(path.join(__dirname, '..', 'templates/ci/ai-review-gated-merge.yml'), 'utf8');
    assert.match(tpl, /node ai-review-stage-gate\.js --repo "\$GITHUB_REPOSITORY" --pr "\$PR_NUMBER"/);
    assert.match(tpl, /--match-head-commit "\$GATE_SHA"/);
    assert.ok(tpl.indexOf('ai-review-stage-gate.js --repo') < tpl.indexOf('gh pr merge "$PR_NUMBER" --auto'));
    assert.doesNotMatch(tpl.replace(/#.*$/gm, ''), /secrets: inherit|workflow_dispatch/);
});

test('the stage gate is a governance file (carve-out)', () => {
    const { CARVE_OUT, detectCarveOut } = require('../scripts/review-pr.js');
    assert.ok(CARVE_OUT.includes('scripts/ai-review-stage-gate.js'));
    assert.deepEqual(detectCarveOut(['scripts/ai-review-stage-gate.js']), ['scripts/ai-review-stage-gate.js']);
});
