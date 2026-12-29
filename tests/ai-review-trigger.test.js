'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const {
    DEFAULT_MODE,
    TRIGGER_LABEL,
    WAITING_MESSAGE,
    normalizeTriggerMode,
    evaluateTrigger,
    buildWaitingGateChecks,
} = require('../scripts/ai-review-trigger.js');
const { CARVE_OUT, detectCarveOut } = require('../scripts/review-pr.js');

const root = path.join(__dirname, '..');

test('normalizeTriggerMode defaults empty/unset to on-demand and rejects unknown values', () => {
    assert.equal(DEFAULT_MODE, 'on-demand');
    assert.equal(normalizeTriggerMode(undefined), 'on-demand');
    assert.equal(normalizeTriggerMode(''), 'on-demand');
    assert.equal(normalizeTriggerMode('  ON-DEMAND '), 'on-demand');
    assert.equal(normalizeTriggerMode('auto'), 'auto');
    assert.equal(normalizeTriggerMode('AUTO'), 'auto');
    assert.throws(() => normalizeTriggerMode('manual'), /Invalid AI_REVIEW_TRIGGER/);
});

test('on-demand mode holds normal pull_request pushes in fail-closed waiting state', () => {
    for (const action of ['opened', 'synchronize', 'reopened']) {
        for (const isSameRepo of [true, false]) {
            const r = evaluateTrigger({
                triggerMode: 'on-demand',
                eventName: 'pull_request',
                action,
                isSameRepo,
                hasInfisicalConfig: isSameRepo,
            });
            assert.equal(r.mode, 'on-demand');
            assert.equal(r.decision, 'waiting');
            assert.equal(r.consumeLabel, false);
            assert.match(r.reason, /waiting for AI review/);
        }
    }
});

test('on-demand mode runs on ai-review label addition, leftover label, or workflow_dispatch, and consumes the label', () => {
    const labeled = evaluateTrigger({
        triggerMode: 'on-demand',
        eventName: 'pull_request_target',
        action: 'labeled',
        labelName: TRIGGER_LABEL,
        labels: [TRIGGER_LABEL],
    });
    assert.equal(labeled.decision, 'run');
    assert.equal(labeled.consumeLabel, true);

    const dispatch = evaluateTrigger({
        triggerMode: 'on-demand',
        eventName: 'workflow_dispatch',
    });
    assert.equal(dispatch.decision, 'run');
    assert.equal(dispatch.consumeLabel, true);

    // Unrelated label does NOT re-run. A leftover ai-review label on
    // synchronize/reopened is still a request: GitHub emits no second
    // `labeled` event when the label is already present.
    const otherLabel = evaluateTrigger({
        triggerMode: 'on-demand',
        eventName: 'pull_request_target',
        action: 'labeled',
        labelName: 'dependencies',
        labels: ['dependencies'],
    });
    assert.equal(otherLabel.decision, 'skip');

    const syncWithLabel = evaluateTrigger({
        triggerMode: 'on-demand',
        eventName: 'pull_request_target',
        action: 'synchronize',
        labels: [TRIGGER_LABEL],
    });
    assert.equal(syncWithLabel.decision, 'run');
    assert.equal(syncWithLabel.consumeLabel, true);
});

test('auto mode preserves legacy in-repo pull_request and sticky fork ai-review behavior', () => {
    const inRepo = evaluateTrigger({
        triggerMode: 'auto',
        eventName: 'pull_request',
        action: 'synchronize',
        isSameRepo: true,
        hasInfisicalConfig: true,
    });
    assert.equal(inRepo.decision, 'run');
    assert.equal(inRepo.consumeLabel, false);

    const forkPr = evaluateTrigger({
        triggerMode: 'auto',
        eventName: 'pull_request',
        action: 'opened',
        isSameRepo: false,
        hasInfisicalConfig: false,
    });
    assert.equal(forkPr.decision, 'skip');

    const forkLabeled = evaluateTrigger({
        triggerMode: 'auto',
        eventName: 'pull_request_target',
        action: 'labeled',
        labelName: TRIGGER_LABEL,
        labels: [TRIGGER_LABEL],
    });
    assert.equal(forkLabeled.decision, 'run');
    assert.equal(forkLabeled.consumeLabel, false);

    const forkSync = evaluateTrigger({
        triggerMode: 'auto',
        eventName: 'pull_request_target',
        action: 'synchronize',
        labels: [TRIGGER_LABEL],
    });
    assert.equal(forkSync.decision, 'run');
    assert.equal(forkSync.consumeLabel, false);
});

test('buildWaitingGateChecks emits fail-closed non-pass for all four gates and all', () => {
    const checks = buildWaitingGateChecks();
    for (const id of ['premise', 'framing', 'code', 'compliance', 'all']) {
        assert.equal(checks[id].ok, false, id);
        assert.equal(checks[id].message, WAITING_MESSAGE);
    }
});

test('scripts/ai-review-trigger.js is in the governance carve-out', () => {
    assert.ok(CARVE_OUT.includes('scripts/ai-review-trigger.js'));
    assert.deepEqual(detectCarveOut(['scripts/ai-review-trigger.js']), ['scripts/ai-review-trigger.js']);
});

test('workflow, caller, release, and governance wire on-demand trigger cleanly and backward-compatibly', () => {
    const yml = fs.readFileSync(path.join(root, '.github/workflows/ai-review.yml'), 'utf8');
    const caller = fs.readFileSync(path.join(root, 'templates/ci/ai-review-caller.yml'), 'utf8');
    const release = fs.readFileSync(path.join(root, '.github/workflows/release.yml'), 'utf8');
    const gov = fs.readFileSync(path.join(root, 'docs/AI_REVIEW_GOVERNANCE.md'), 'utf8');

    // Trigger step runs before checkout in advisory so waiting PRs spend zero credits.
    const advisory = yml.slice(yml.indexOf('\n  advisory:'), yml.indexOf('\n  gate:'));
    const triggerIdx = advisory.indexOf('name: Resolve trigger state');
    const checkoutIdx = advisory.indexOf('uses: actions/checkout@v4');
    assert.ok(triggerIdx > -1 && checkoutIdx > -1 && triggerIdx < checkoutIdx, 'trigger check must precede checkout');
    assert.match(advisory, /Waiting for AI review/);
    assert.match(advisory, /TRIGGER_WAITING: \$\{\{ steps\.trigger\.outputs\.waiting \}\}/);

    // Caller forwards optional trigger-mode without adding permissions or events.
    assert.match(caller, /trigger-mode: \$\{\{ vars\.AI_REVIEW_TRIGGER \|\| 'on-demand' \}\}/);

    // Release promotion explicitly requests AI review in on-demand mode, and
    // its CI-green gate ignores on-demand "Waiting for AI review" check-runs
    // (STEP 3 enforces the dedicated fail-closed AI review stage gate).
    assert.match(release, /AI_REVIEW_TRIGGER: \$\{\{ vars\.AI_REVIEW_TRIGGER \|\| 'on-demand' \}\}/);
    assert.match(release, /gh pr edit "\$PR_NUM" --repo "\$GITHUB_REPOSITORY" --add-label ai-review/);
    assert.match(release, /check-runs\?filter=latest&per_page=100/);
    assert.match(release, /AI Review \\\\\(/);

    // Governance documents Decision [2026-12-25-0001], waiting state, and fleet propagation.
    assert.match(gov, /Decision \[2026-12-25-0001\]/);
    assert.match(gov, /Waiting for AI review/);
    assert.match(gov, /AI_REVIEW_TRIGGER=auto/);
    assert.match(gov, /scripts\/ai-review-trigger\.js/);
});
