// Issue #826: from 1 February 2027 Google requires external AI agents to reach
// Workspace data through the Google-hosted MCP servers or the official CLI
// (`gwscli`). These tests keep the setup guides on that path.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), 'utf8');

const PRIMARY_GUIDES = [
    'docs/mcp-setup/google-workspace.md',
    'docs/mcp-setup/google-workspace-agentic-clients.md',
];

const SOURCES = [
    'https://workspaceupdates.googleblog.com/2026/11/mcp-servers-cli-standardized-usage-tiers-now-available.html',
    'https://developers.google.com/workspace/guides/configure-mcp-servers',
    'https://workspace.google.com/terms/ai-tools/',
];

for (const guide of PRIMARY_GUIDES) {
    test(`${guide} states the 1 February 2027 rule near the top, with sources`, () => {
        const text = read(guide);
        const firstSection = text.indexOf('\n## ');
        const box = text.indexOf('**Before 1 February 2027**');
        assert.ok(box !== -1 && box < firstSection, 'the policy box must come before the first section');
        for (const url of SOURCES) {
            assert.ok(text.includes(url), `missing source link: ${url}`);
        }
        assert.match(text, /Use this client for an AI-powered agent/);
        assert.match(text, /is_agentic/);
        assert.match(text, /internal/i);
    });
}

test('the Google-hosted servers come before the custom server in the generic guide', () => {
    const text = read('docs/mcp-setup/google-workspace.md');
    const hosted = text.indexOf('## Default Path: Google-Hosted MCP Servers');
    const custom = text.indexOf('## Custom Or Self-Hosted Server');
    assert.ok(hosted !== -1 && custom !== -1 && hosted < custom);
    for (const product of ['gmail', 'calendar', 'drive', 'docs', 'sheets', 'slides', 'chat', 'tasks']) {
        assert.ok(text.includes(`https://${product}mcp.googleapis.com/mcp/v1`), `missing endpoint: ${product}`);
    }
    assert.match(text, /5,000 requests per day/);
    assert.match(text, /`search_threads`/);
});

test('every doc that sends readers to `gws` or the REST-based plugin carries the policy notice', () => {
    const docs = execFileSync('git', ['ls-files', 'docs'], { cwd: ROOT, encoding: 'utf8' })
        .split('\n')
        .filter((file) => file.endsWith('.md') && file !== 'docs/DECISION_LOG.md');
    const setupCommand = /gws auth (?:setup|login)|npm install -g @googleworkspace\/cli\b|agy plugin install https:\/\/github\.com\/(?:googleworkspace\/cli|gemini-cli-extensions\/workspace)/;
    const matching = docs.filter((file) => setupCommand.test(read(file)));
    assert.ok(matching.length > 0, 'the pattern should match at least the gws guide');
    for (const file of matching) {
        assert.match(read(file), /1 February 2027/, `${file} gives these setup commands without the policy notice`);
    }
});
