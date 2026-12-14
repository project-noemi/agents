'use strict';

/**
 * Headers and non-2xx diagnostics shared by every outbound call to the
 * NewPush AI gateway (and the reviewer's raw generateContent POST, which
 * has the same shape).
 *
 * Node's https.request sends no User-Agent and no Accept. The gateway's
 * Cloudflare OWASP ruleset stays on even when a WAF skip rule waives Super
 * Bot Fight Mode, and a header-less client is a common 403 (HTML challenge
 * page, not a LiteLLM budget refusal). Global fetch is a different path:
 * undici supplies its own User-Agent, which is why GET /v1/models can
 * succeed in the same run that POST /v1/chat/completions is challenged.
 *
 * The token is never placed in these headers except by the caller, as
 * Authorization, and never copied into an error message.
 */

const fs = require('fs');
const path = require('path');

const PRODUCT = 'noemi-reviewer';
const TOOLING_REPO = 'project-noemi/agents';
const REPO_SHAPE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

let cachedVersion = '';

function packageVersion() {
  if (cachedVersion) return cachedVersion;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    cachedVersion = String(pkg.version || '0.0.0');
  } catch {
    cachedVersion = '0.0.0';
  }
  return cachedVersion;
}

/**
 * Identifying User-Agent. `GITHUB_REPOSITORY` (owner/repo) is the contact
 * URL when it is a safe single-line repo slug; otherwise the tooling repo.
 * A value with whitespace or a newline cannot become a header.
 */
function reviewerUserAgent(env = process.env) {
  const raw = String((env && env.GITHUB_REPOSITORY) || '').trim();
  const repo = REPO_SHAPE.test(raw) ? raw : TOOLING_REPO;
  return `${PRODUCT}/${packageVersion()} (+https://github.com/${repo})`;
}

/**
 * Base headers for a gateway request. `extra` wins on key collision so a
 * caller can set Authorization and Content-Type. Does not include a token.
 */
function gatewayHeaders(extra = {}, env = process.env) {
  return {
    Accept: 'application/json',
    'User-Agent': reviewerUserAgent(env),
    ...extra,
  };
}

/** One header from a fetch Headers object or a node:http header map. */
function headerValue(headers, name) {
  if (!headers || !name) return '';
  if (typeof headers.get === 'function') {
    const direct = headers.get(name);
    return direct == null ? '' : String(direct);
  }
  const want = String(name).toLowerCase();
  const key = Object.keys(headers).find((item) => item.toLowerCase() === want);
  if (!key) return '';
  const value = headers[key];
  if (value == null) return '';
  return String(Array.isArray(value) ? value[0] : value);
}

/**
 * Header values that are safe to print. Strips CR/LF and the request's
 * own key (a proxy must not be able to echo it back into the log line).
 */
function sanitizeHeader(value, apiKey) {
  let out = String(value || '').replace(/[\r\n]+/g, ' ').trim();
  const secret = typeof apiKey === 'string' ? apiKey.trim() : '';
  if (secret.length >= 8) out = out.split(secret).join('[redacted]');
  return out
    .replace(/sk-[A-Za-z0-9_-]+/g, 'sk-REDACTED')
    .replace(/Bearer\s+\S+/gi, 'Bearer REDACTED')
    .slice(0, 200);
}

/** cf-ray and server, when the response carried them. */
function responseDiagnostics(headers, apiKey) {
  const cfRay = sanitizeHeader(headerValue(headers, 'cf-ray'), apiKey);
  const server = sanitizeHeader(headerValue(headers, 'server'), apiKey);
  const parts = [];
  if (cfRay) parts.push(`cf-ray=${cfRay}`);
  if (server) parts.push(`server=${server}`);
  return { cfRay, server, meta: parts.join(' ') };
}

const CLOUDFLARE_CHALLENGE_MESSAGE = 'Cloudflare returned an HTML challenge page. This is a WAF block, not a LiteLLM budget or model-access refusal.';

/**
 * True when a non-JSON body is a Cloudflare challenge page.
 * A JSON API error that merely travelled through Cloudflare (cf-ray on a
 * budget refusal) is not a challenge: the body has to start as HTML.
 */
function isCloudflareChallenge(raw, headers) {
  const text = String(raw || '').trim();
  if (!text || text.startsWith('{') || text.startsWith('[')) return false;
  const html = /^<!doctype\s+html/i.test(text) || /^<html[\s>]/i.test(text);
  if (!html) return false;
  if (/cloudflare/i.test(text) || /attention required/i.test(text)) return true;
  const server = headerValue(headers, 'server');
  if (/cloudflare/i.test(server)) return true;
  if (headerValue(headers, 'cf-ray') || headerValue(headers, 'cf-mitigated')) return true;
  return false;
}

module.exports = {
  CLOUDFLARE_CHALLENGE_MESSAGE,
  PRODUCT,
  TOOLING_REPO,
  gatewayHeaders,
  headerValue,
  isCloudflareChallenge,
  packageVersion,
  responseDiagnostics,
  reviewerUserAgent,
  sanitizeHeader,
};
