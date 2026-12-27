'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { chatJson, completionTokenFields } = require('../scripts/model-chat.js');
const {
    GATES,
    MAX_DIFF_FILE_CHARS,
    MAX_DIFF_TOTAL_CHARS,
    DEFAULT_REVIEW_MAX_TOKENS,
    DEFAULT_REVIEW_REASONING_EFFORT,
    reviewMaxTokens,
    reviewReasoningEffort,
    reviewMaxDiffChars,
    limitDiffForPrompt,
    buildGatePrompt,
    callGatewayGate,
    callGeminiOnce,
} = require('../scripts/review-pr.js');

test('reviewMaxTokens defaults to 16384, honors AI_REVIEW_MAX_TOKENS, and ignores invalid values', () => {
    assert.equal(DEFAULT_REVIEW_MAX_TOKENS, 16384);
    assert.equal(reviewMaxTokens({}), 16384);
    assert.equal(reviewMaxTokens({ AI_REVIEW_MAX_TOKENS: '8192' }), 8192);
    assert.equal(reviewMaxTokens({ AI_REVIEW_MAX_TOKENS: '500' }), 16384);
    assert.equal(reviewMaxTokens({ AI_REVIEW_MAX_TOKENS: 'abc' }), 16384);
});

test('reviewReasoningEffort defaults to medium, honors valid overrides, and supports off/none', () => {
    assert.equal(DEFAULT_REVIEW_REASONING_EFFORT, 'medium');
    assert.equal(reviewReasoningEffort({}), 'medium');
    assert.equal(reviewReasoningEffort({ AI_REVIEW_REASONING_EFFORT: 'low' }), 'low');
    assert.equal(reviewReasoningEffort({ AI_REVIEW_REASONING_EFFORT: 'HIGH' }), 'high');
    assert.equal(reviewReasoningEffort({ AI_REVIEW_REASONING_EFFORT: 'off' }), undefined);
    assert.equal(reviewReasoningEffort({ AI_REVIEW_REASONING_EFFORT: 'none' }), undefined);
    assert.equal(reviewReasoningEffort({ AI_REVIEW_REASONING_EFFORT: 'invalid' }), 'medium');
});

test('completionTokenFields accepts explicit maxTokens without changing the 65536 writer default', () => {
    assert.equal(
        completionTokenFields('https://ai-gw.newpush.com/v1', {}, 'google/gemini-3.1-pro-preview').max_completion_tokens,
        65536,
    );
    assert.equal(
        completionTokenFields('https://ai-gw.newpush.com/v1', {}, 'google/gemini-3.1-pro-preview', 16384).max_completion_tokens,
        16384,
    );
});

test('callGatewayGate sends bounded max_completion_tokens and reasoning_effort', async () => {
    let sentBody = null;
    const fetchImpl = async (_url, init) => {
        sentBody = JSON.parse(init.body);
        return {
            ok: true,
            status: 200,
            headers: {},
            json: async () => ({
                choices: [{
                    message: { content: JSON.stringify({ findings: [], rationale: 'clean' }) },
                    finish_reason: 'stop',
                }],
            }),
        };
    };
    const reply = await callGatewayGate(
        'google/gemini-3.1-pro-preview',
        'prompt',
        { openaiBase: 'https://ai-gw.newpush.com/v1', apiKey: 'sk-test-token-1234' },
        fetchImpl,
    );
    assert.deepEqual(reply.findings, []);
    assert.equal(sentBody.max_completion_tokens, DEFAULT_REVIEW_MAX_TOKENS);
    assert.equal(sentBody.reasoning_effort, DEFAULT_REVIEW_REASONING_EFFORT);
});

test('callGeminiOnce sends bounded maxOutputTokens on direct Vertex', async () => {
    let sentBody = null;
    const fetchImpl = async (_url, init) => {
        sentBody = JSON.parse(init.body);
        return {
            ok: true,
            status: 200,
            headers: {},
            json: async () => ({
                candidates: [{
                    content: { parts: [{ text: JSON.stringify({ findings: [], rationale: 'clean' }) }] },
                }],
            }),
        };
    };
    const reply = await callGeminiOnce(
        'gemini-3.1-pro-preview',
        'prompt',
        'ya29.test',
        { backend: 'vertex', project: 'project-noemi', location: 'global' },
        fetchImpl,
    );
    assert.deepEqual(reply.findings, []);
    assert.equal(sentBody.generationConfig.maxOutputTokens, DEFAULT_REVIEW_MAX_TOKENS);
});

test('chatJson forwards explicit maxCompletionTokens', async () => {
    let sentBody = null;
    const fetchImpl = async (_url, init) => {
        sentBody = JSON.parse(init.body);
        return {
            ok: true,
            status: 200,
            headers: {},
            json: async () => ({
                choices: [{ message: { content: '{"ok":true}' }, finish_reason: 'stop' }],
            }),
        };
    };
    await chatJson({
        apiBase: 'https://ai-gw.newpush.com/v1',
        apiKey: 'sk-test-token-1234',
        model: 'google/gemini-3.1-pro-preview',
        messages: [{ role: 'user', content: 'hi' }],
        maxCompletionTokens: 4096,
        fetchImpl,
    });
    assert.equal(sentBody.max_completion_tokens, 4096);
});

test('limitDiffForPrompt enforces total diff budget across many medium files while keeping headers', () => {
    assert.equal(MAX_DIFF_TOTAL_CHARS, 400000);
    assert.equal(reviewMaxDiffChars({}), 400000);
    assert.equal(reviewMaxDiffChars({ AI_REVIEW_MAX_DIFF_CHARS: '200000' }), 200000);

    const fileA = `diff --git a/a.js b/a.js\n+${'a'.repeat(500)}\n`;
    const fileB = `diff --git a/b.js b/b.js\n+${'b'.repeat(500)}\n`;
    const fileC = `diff --git a/c.js b/c.js\n+${'c'.repeat(500)}\n`;
    const out = limitDiffForPrompt(`${fileA}${fileB}${fileC}`, {
        maxFileChars: MAX_DIFF_FILE_CHARS,
        maxTotalChars: 1100,
    });
    assert.ok(out.includes('a'.repeat(100)), 'first file stays intact');
    assert.ok(out.includes('b'.repeat(100)), 'second file stays intact');
    assert.equal(out.includes('c'.repeat(100)), false, 'third file body omitted when total budget reached');
    assert.match(out, /diff --git a\/c\.js b\/c\.js/);
    assert.match(out, /total diff budget 1100 characters reached/);
});

test('buildGatePrompt keeps a byte-identical shared prefix through </diff> across all four gates for prompt caching', () => {
    const ctx = {
        title: 'Add feature X',
        body: 'Implements X cleanly.',
        files: ['src/x.js', 'tests/x.test.js'],
        diff: 'diff --git a/src/x.js b/src/x.js\n+export const x = 1;\n',
        repo: 'project-noemi/agents',
        pr: '999',
        reviewDate: '2026-12-25',
        baseRef: 'develop',
        baseSha: '111111111111',
        headSha: '222222222222',
        sentinelSpec: '# Sentinel\nVerify everything.',
        complianceGuidance: '# Compliance\nCheck EU AI Act duties.',
    };
    const prompts = GATES.map((g) => buildGatePrompt(g, ctx));
    const prefixes = prompts.map((p) => {
        const end = p.indexOf('</diff>');
        assert.ok(end > 0, 'prompt must contain </diff>');
        return p.slice(0, end + '</diff>'.length);
    });
    for (let i = 1; i < prefixes.length; i += 1) {
        assert.equal(prefixes[i], prefixes[0], `gate ${GATES[i].id} prefix must match gate ${GATES[0].id} byte-for-byte`);
    }
    // Gate-specific instructions still appear after </diff>.
    for (let i = 0; i < GATES.length; i += 1) {
        const suffix = prompts[i].slice(prefixes[i].length);
        assert.match(suffix, new RegExp(`## Gate: ${GATES[i].id}`));
    }
});
