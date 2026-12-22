'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');

const {
  gatewayHeaders,
  isCloudflareChallenge,
  responseDiagnostics,
  reviewerUserAgent,
} = require('../scripts/gateway-http.js');
const { chatJson, listChatModels } = require('../scripts/model-chat.js');
const { callGemini, geminiPost } = require('../scripts/review-pr.js');

const TOKEN = 'gw-test-token-value';
const CHALLENGE_HTML = '<!DOCTYPE html><html><head><title>Attention Required! | Cloudflare</title></head>'
  + `<body>blocked ${TOKEN}</body></html>`;

function listen(handler) {
  const server = http.createServer(handler);
  return new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
    server.on('error', reject);
  });
}

test('reviewer User-Agent names the package and the repository, and rejects a header injection', () => {
  const ua = reviewerUserAgent({ GITHUB_REPOSITORY: 'Pioneer-Marketing-Hungary/Pioneer-Marketing-Agents' });
  assert.match(ua, /^noemi-reviewer\/\d+\.\d+\.\d+ \(\+https:\/\/github\.com\/Pioneer-Marketing-Hungary\/Pioneer-Marketing-Agents\)$/);
  assert.match(reviewerUserAgent({}), /\(\+https:\/\/github\.com\/project-noemi\/agents\)$/);
  assert.match(reviewerUserAgent({ GITHUB_REPOSITORY: '  ' }), /project-noemi\/agents/);
  assert.match(reviewerUserAgent({ GITHUB_REPOSITORY: 'evil\r\nX-Injected: 1' }), /project-noemi\/agents/);
  const headers = gatewayHeaders({ Authorization: `Bearer ${TOKEN}` }, {
    GITHUB_REPOSITORY: 'Pioneer-Marketing-Hungary/Pioneer-Marketing-Agents',
  });
  assert.equal(headers.Accept, 'application/json');
  assert.equal(headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(headers['User-Agent'], ua);
  assert.doesNotMatch(headers['User-Agent'], /gw-test-token-value/);
});

test('Cloudflare HTML is a challenge; a JSON 403 that passed through Cloudflare is not', () => {
  assert.equal(isCloudflareChallenge(CHALLENGE_HTML, { 'cf-ray': 'abc', server: 'cloudflare' }), true);
  assert.equal(isCloudflareChallenge(`  ${CHALLENGE_HTML}`, {}), true);
  assert.equal(
    isCloudflareChallenge('{"error":{"type":"budget_exceeded","message":"cloudflare"}}', {
      'cf-ray': 'ray', server: 'cloudflare',
    }),
    false,
  );
  assert.equal(isCloudflareChallenge('<!DOCTYPE html><html><title>Other proxy</title></html>', {}), false);
  const diag = responseDiagnostics({ 'CF-Ray': `ray ${TOKEN}`, Server: 'cloudflare' }, TOKEN);
  assert.equal(diag.cfRay.includes(TOKEN), false);
  assert.match(diag.meta, /cf-ray=/);
  assert.match(diag.meta, /server=cloudflare/);
});

test('chatJson production POST sends Accept and User-Agent and does not log a Cloudflare page', async () => {
  let seen = null;
  const server = await listen((req, res) => {
    seen = req.headers;
    res.writeHead(403, {
      'content-type': 'text/html',
      'cf-ray': '9a1b2c3d4e5f-IAD',
      server: 'cloudflare',
    });
    res.end(CHALLENGE_HTML);
  });
  const { port } = server.address();
  try {
    await assert.rejects(
      () => chatJson({
        apiBase: `http://127.0.0.1:${port}/v1`,
        apiKey: TOKEN,
        model: 'google/gemini-3.1-pro-preview',
        messages: [{ role: 'user', content: 'review' }],
        timeoutMs: 5000,
        label: 'Gemini',
      }),
      (err) => {
        assert.equal(err.status, 403);
        assert.equal(err.code, 'cloudflare-challenge');
        assert.match(err.message, /cf-ray=9a1b2c3d4e5f-IAD/);
        assert.match(err.message, /server=cloudflare/);
        assert.match(err.message, /WAF block/);
        assert.equal(/<!doctype html/i.test(err.message), false);
        assert.equal(err.message.includes(TOKEN), false);
        assert.equal(err.message.includes('budget-or-forbidden'), false);
        return true;
      },
    );
  } finally {
    server.close();
  }
  assert.equal(seen.accept, 'application/json');
  assert.match(seen['user-agent'], /^noemi-reviewer\//);
  assert.equal(seen.authorization, `Bearer ${TOKEN}`);
  assert.equal(seen['user-agent'].includes(TOKEN), false);
});

test('a JSON 403 keeps budget-or-forbidden and still records cf-ray', async () => {
  await assert.rejects(
    () => chatJson({
      apiBase: 'https://ai-gw.newpush.com/v1',
      apiKey: TOKEN,
      model: 'google/gemini-3.1-pro-preview',
      messages: [],
      label: 'Gemini',
      fetchImpl: async () => ({
        ok: false,
        status: 403,
        headers: { 'cf-ray': 'budget-ray', server: 'cloudflare' },
        text: async () => `{"error":{"type":"key_model_access_denied","message":"${TOKEN} echoed"}}`,
      }),
    }),
    (err) => err.status === 403
      && err.code === 'budget-or-forbidden'
      && err.upstreamStatus === 403
      && /cf-ray=budget-ray/.test(err.message)
      && /server=cloudflare/.test(err.message)
      && /\[redacted\] echoed/.test(err.message)
      && !err.message.includes(TOKEN)
      && !/WAF block/.test(err.message),
  );
});

test('fetchImpl chat and model list send the same Accept and User-Agent', async () => {
  const seen = [];
  const fetchImpl = async (url, opts) => {
    seen.push({ url, headers: opts.headers });
    if (String(url).endsWith('/models')) {
      return { ok: true, status: 200, json: async () => ({ data: [{ id: 'google/gemini-3.1-pro-preview' }] }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ finish_reason: 'stop', message: { content: '{"ok":true}' } }] }),
    };
  };
  await chatJson({
    apiBase: 'https://ai-gw.newpush.com/v1',
    apiKey: TOKEN,
    model: 'google/gemini-3.1-pro-preview',
    messages: [{ role: 'user', content: 'x' }],
    fetchImpl,
  });
  await listChatModels({ apiBase: 'https://ai-gw.newpush.com/v1', apiKey: TOKEN, fetchImpl });
  assert.equal(seen.length, 2);
  for (const call of seen) {
    assert.equal(call.headers.Accept, 'application/json');
    assert.match(call.headers['User-Agent'], /^noemi-reviewer\//);
    assert.equal(call.headers.Authorization, `Bearer ${TOKEN}`);
  }
});

test('geminiPost and callGemini send the gateway headers and surface a challenge without the page', async () => {
  let seen = null;
  const server = await listen((req, res) => {
    seen = req.headers;
    res.writeHead(403, { 'cf-ray': 'gem-ray', server: 'cloudflare', 'content-type': 'text/html' });
    res.end(CHALLENGE_HTML);
  });
  const { port } = server.address();
  try {
    const res = await geminiPost(`http://127.0.0.1:${port}/google`, {
      token: TOKEN, body: '{}', timeoutMs: 5000,
    });
    assert.equal(res.status, 403);
    assert.equal(res.headers['cf-ray'], 'gem-ray');
    const raw = await res.text();
    assert.match(raw, /DOCTYPE html/i);
  } finally {
    server.close();
  }
  assert.equal(seen.accept, 'application/json');
  assert.match(seen['user-agent'], /^noemi-reviewer\//);
  assert.equal(seen['content-type'], 'application/json');

  const cfg = { backend: 'generativelanguage', project: '', location: 'global' };
  let calls = 0;
  await assert.rejects(
    () => callGemini('models/x', 'hi', TOKEN, cfg, async (url, opts) => {
      calls += 1;
      assert.equal(opts.headers.Accept, 'application/json');
      assert.match(opts.headers['User-Agent'], /^noemi-reviewer\//);
      assert.equal(opts.headers.Authorization, `Bearer ${TOKEN}`);
      return {
        ok: false,
        status: 403,
        headers: { 'cf-ray': 'call-ray', server: 'cloudflare' },
        text: async () => CHALLENGE_HTML,
      };
    }),
    (err) => err.status === 403
      && err.code === 'cloudflare-challenge'
      && /cf-ray=call-ray/.test(err.message)
      && /server=cloudflare/.test(err.message)
      && !/doctype/i.test(err.message)
      && !err.message.includes(TOKEN),
  );
  assert.equal(calls, 1);
});
