#!/usr/bin/env node
/**
 * resilience_helpers.js
 * Standardized exponential backoff utility for Node.js agents and tools.
 * Satisfies REQUIREMENTS.md resilience mandate (Exponential Backoff pattern).
 *
 * Usage:
 *   const { withRetry } = require('./resilience_helpers');
 *   const result = await withRetry(() => fetch('https://api.example.com'), { maxRetries: 5 });
 */

/**
 * Execute an async function with exponential backoff retry logic.
 * @param {Function} fn - Async function to execute
 * @param {Object} options
 * @param {number} options.maxRetries - Maximum retry attempts (default: 5)
 * @param {number} options.baseDelayMs - Initial delay in ms (default: 1000)
 * @param {number} options.maxDelayMs - Maximum delay cap in ms (default: 30000)
 * @param {number} options.jitterFactor - Jitter multiplier 0-1 (default: 0.2)
 * @param {Function} options.retryIf - Predicate: (err) => bool, default retries all errors
 * @param {Function} [options.delayFor] - Optional (err, attempt) => ms. A finite,
 *   non-negative return replaces the exponential delay for that attempt (e.g. a
 *   server's Retry-After). Anything else keeps the default schedule.
 * @param {Function} [options.onRetry] - ({ attempt, maxRetries, delay, err }) => void, where
 *   `attempt` is the attempt that just failed and `maxRetries` is the total number of attempts.
 *   Default logs to console.warn; pass a no-op when stderr is reserved (e.g. JSON audit output).
 * @returns {Promise<*>}
 */
async function withRetry(fn, options = {}) {
  const {
    maxRetries = 5,
    baseDelayMs = 1000,
    maxDelayMs = 30000,
    jitterFactor = 0.2,
    retryIf = () => true,
    delayFor,
    onRetry = ({ attempt, maxRetries: max, delay, err }) =>
      console.warn(`[resilience] Attempt ${attempt}/${max} failed: ${err.message}. Retrying in ${delay}ms...`),
  } = options;

  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries || !retryIf(err)) {
        throw err;
      }
      const exponentialDelay = Math.min(baseDelayMs * Math.pow(2, attempt), maxDelayMs);
      const jitter = exponentialDelay * jitterFactor * Math.random();
      const custom = typeof delayFor === 'function' ? delayFor(err, attempt) : undefined;
      const delay = Number.isFinite(custom) && custom >= 0
        ? Math.round(custom)
        : Math.round(exponentialDelay + jitter);
      // maxRetries counts retries, so the run makes maxRetries + 1 attempts in all.
      onRetry({ attempt: attempt + 1, maxRetries: maxRetries + 1, delay, err });
      await sleep(delay);
    }
  }
  throw lastError;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { withRetry, sleep };
