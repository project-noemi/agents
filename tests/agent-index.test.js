'use strict';

// The Agent Index: role extraction (AGENTS.md, "Agent Index Richness") and the
// committed docs/AGENT_INDEX.md that generate_all.js writes.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { AGENT_INDEX_DOC, buildAgentIndex, buildAgentIndexDocument, discoverAgents } = require('../scripts/context_helpers');

const root = path.join(__dirname, '..');

function agentsFixture(specs) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-index-'));
    for (const [rel, body] of Object.entries(specs)) {
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        fs.writeFileSync(path.join(dir, rel), body);
    }
    return dir;
}

test('the role is the full first paragraph, not the first sentence', () => {
    const dir = agentsFixture({
        'coding/demo.md': [
            '# Demo Agent',
            '',
            '## Role',
            'Performance agent for **Next.js 16** apps. Measures first,',
            'then changes one thing at a time.',
            '',
            'A second paragraph that is not part of the summary.',
            '',
            '## Tone',
            'Plain.',
            ''
        ].join('\n')
    });
    const [agent] = discoverAgents(dir);
    assert.equal(agent.role, 'Performance agent for **Next.js 16** apps. Measures first, then changes one thing at a time.');
});

test('a long first paragraph is kept whole', () => {
    const sentence = 'This agent does one careful thing and records it. ';
    const dir = agentsFixture({ 'ops/long.md': `# Long\n\n## Role\n${sentence.repeat(10).trim()}\n\n## Tone\nPlain.\n` });
    const [agent] = discoverAgents(dir);
    assert.equal(agent.role, sentence.repeat(10).trim());
});

test('a pipe in a role cannot break the table', () => {
    const index = buildAgentIndex([{ path: 'agents/x/a.md', title: 'A', role: 'reads | writes', domain: 'x' }]);
    assert.match(index, /\| reads \\\| writes \|/);
});

test('docs/AGENT_INDEX.md is current: generate_all.js has been run since the last spec change', () => {
    const committed = fs.readFileSync(path.join(root, AGENT_INDEX_DOC), 'utf8');
    assert.equal(committed, buildAgentIndexDocument(discoverAgents(path.join(root, 'agents'))),
        'Run `node scripts/generate_all.js` and commit docs/AGENT_INDEX.md.');
});

test('every spec link in docs/AGENT_INDEX.md resolves', () => {
    const doc = fs.readFileSync(path.join(root, AGENT_INDEX_DOC), 'utf8');
    const targets = [...doc.matchAll(/\]\((\.\.\/agents\/[^)]+)\)/g)].map((m) => m[1]);
    assert.equal(targets.length, discoverAgents(path.join(root, 'agents')).length);
    for (const target of targets) {
        assert.ok(fs.existsSync(path.join(root, 'docs', target)), target);
    }
});
