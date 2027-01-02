#!/usr/bin/env node
/**
 * Trigger decision logic for `.github/workflows/ai-review.yml`
 * (Decision [2026-12-25-0001]).
 *
 * WHY
 *   Running Gemini Pro on every work-in-progress push burns review credits on
 *   commits that are not ready to merge. In the default `on-demand` mode,
 *   normal `pull_request` pushes (`opened`, `synchronize`, `reopened`) do not
 *   invoke the model — they place the PR in a fail-closed "Waiting for AI
 *   review" state (mirroring "waiting for human review") until a human or
 *   automation explicitly requests review via the `ai-review` label or
 *   `workflow_dispatch`. A leftover `ai-review` label on `synchronize` or
 *   `reopened` is still a request: GitHub emits no second `labeled` event
 *   when the label is already present.
 *
 *   Any repository or private fork that prefers automatic review on every
 *   in-repo push sets `AI_REVIEW_TRIGGER=auto` (org or repo Actions variable,
 *   or caller `trigger-mode: auto`) with no workflow file edits.
 *
 * This module is in `CARVE_OUT` (scripts/review-pr.js) and unit-tested in
 * `tests/ai-review-trigger.test.js`.
 */

'use strict';

const VALID_MODES = Object.freeze(['on-demand', 'auto']);
const DEFAULT_MODE = 'on-demand';
const TRIGGER_LABEL = 'ai-review';
const WAITING_MESSAGE = "waiting for AI review — add the 'ai-review' label or run workflow_dispatch";

/**
 * Normalize `AI_REVIEW_TRIGGER` / `inputs.trigger-mode`.
 * Empty or unset defaults to `on-demand`. Unknown values fail closed.
 * @param {string|undefined|null} raw
 * @returns {'on-demand'|'auto'}
 */
function normalizeTriggerMode(raw) {
  const val = String(raw == null ? '' : raw).trim().toLowerCase();
  if (!val) return DEFAULT_MODE;
  if (VALID_MODES.includes(val)) return val;
  throw new Error(`Invalid AI_REVIEW_TRIGGER '${raw}'; expected 'on-demand' or 'auto'`);
}

/**
 * Decide whether the privileged `advisory` job should run the LLM review,
 * hold the PR in fail-closed "Waiting for AI review", or skip (no-op).
 *
 * @param {object} ctx
 * @param {string} [ctx.triggerMode]     'on-demand' | 'auto' (default 'on-demand')
 * @param {string} ctx.eventName         'pull_request' | 'pull_request_target' | 'workflow_dispatch' | 'workflow_call'
 * @param {string} [ctx.action]          GitHub event action ('opened' | 'synchronize' | 'reopened' | 'labeled' | '')
 * @param {string} [ctx.labelName]       For action === 'labeled', the added label name
 * @param {string[]} [ctx.labels]        Labels currently on the PR
 * @param {boolean} [ctx.isSameRepo]     True when PR head repo === base repo
 * @param {boolean} [ctx.hasInfisicalConfig] True when INFISICAL_PROJECT_ID is set
 * @returns {{
 *   mode: 'on-demand'|'auto',
 *   decision: 'run'|'waiting'|'skip',
 *   consumeLabel: boolean,
 *   reason: string,
 * }}
 */
function evaluateTrigger(ctx) {
  const mode = normalizeTriggerMode(ctx && ctx.triggerMode);
  const eventName = String((ctx && ctx.eventName) || '');
  const action = String((ctx && ctx.action) || '');
  const labelName = String((ctx && ctx.labelName) || '');
  const labels = Array.isArray(ctx && ctx.labels) ? ctx.labels : [];
  const isSameRepo = Boolean(ctx && ctx.isSameRepo);
  const hasInfisicalConfig = Boolean(ctx && ctx.hasInfisicalConfig);

  if (eventName === 'workflow_dispatch') {
    return {
      mode,
      decision: 'run',
      consumeLabel: mode === 'on-demand',
      reason: 'explicit workflow_dispatch request',
    };
  }

  if (eventName === 'pull_request_target') {
    if (action === 'labeled' && labelName === TRIGGER_LABEL) {
      return {
        mode,
        decision: 'run',
        consumeLabel: mode === 'on-demand',
        reason: `explicit '${TRIGGER_LABEL}' label request`,
      };
    }
    // A leftover `ai-review` label is still a review request. GitHub does not
    // emit `labeled` when the label is already present, so on-demand mode must
    // also run on synchronize/reopened while the label remains. The label is
    // consumed after the run, so later WIP pushes return to waiting.
    if (action !== 'labeled' && labels.includes(TRIGGER_LABEL)) {
      return {
        mode,
        decision: 'run',
        consumeLabel: mode === 'on-demand',
        reason: mode === 'auto'
          ? `auto mode: '${TRIGGER_LABEL}' trust-signal label remains on PR`
          : `on-demand mode: leftover '${TRIGGER_LABEL}' label is still a review request`,
      };
    }
    return {
      mode,
      decision: 'skip',
      consumeLabel: false,
      reason: `pull_request_target '${action || 'unknown'}' without '${TRIGGER_LABEL}' label`,
    };
  }

  if (eventName === 'pull_request') {
    if (mode === 'on-demand') {
      return {
        mode,
        decision: 'waiting',
        consumeLabel: false,
        reason: WAITING_MESSAGE,
      };
    }
    if (hasInfisicalConfig || isSameRepo) {
      return {
        mode,
        decision: 'run',
        consumeLabel: false,
        reason: 'auto mode: in-repo pull_request',
      };
    }
    return {
      mode,
      decision: 'skip',
      consumeLabel: false,
      reason: 'auto mode: fork pull_request without privileged config',
    };
  }

  return {
    mode,
    decision: 'skip',
    consumeLabel: false,
    reason: `unsupported event '${eventName}'`,
  };
}

/**
 * Build the fail-closed per-gate check payload emitted when a PR is in
 * "Waiting for AI review" so every gate check reports an explicit waiting
 * non-pass rather than a missing-script warning or skipped pass.
 */
function buildWaitingGateChecks(message = WAITING_MESSAGE) {
  const clean = String(message || WAITING_MESSAGE).replace(/[\r\n]+/g, ' ').slice(0, 350);
  const out = {};
  for (const id of ['premise', 'framing', 'code', 'compliance', 'all']) {
    out[id] = { ok: false, message: clean };
  }
  return out;
}

module.exports = {
  VALID_MODES,
  DEFAULT_MODE,
  TRIGGER_LABEL,
  WAITING_MESSAGE,
  normalizeTriggerMode,
  evaluateTrigger,
  buildWaitingGateChecks,
};
