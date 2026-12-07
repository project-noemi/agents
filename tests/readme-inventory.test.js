const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const repoRoot = path.join(__dirname, '..');

function walk(relativeDir) {
    const absolute = path.join(repoRoot, relativeDir);
    const files = [];

    function visit(dir) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                visit(fullPath);
                continue;
            }
            files.push(path.relative(repoRoot, fullPath).split(path.sep).join('/'));
        }
    }

    visit(absolute);
    return files;
}

// Same rules as project-noemi/website scripts/update-agents-stats.mjs.
function inventory() {
    const skills = walk('skills').filter((file) => {
        if (file.includes('SKILL_TEMPLATE')) return false;
        return file.endsWith('.md') || file.endsWith('definition.json');
    });

    const mcpProtocols = new Set();
    for (const file of walk('mcp-protocols')) {
        const name = file.split('/')[1];
        if (!name) continue;
        if (name.endsWith('.md') || !name.includes('.')) mcpProtocols.add(name);
    }

    const agentUnits = new Set();
    for (const file of walk('agents')) {
        const parts = file.split('/');
        if (parts.length < 3 || !parts[1] || !parts[2]) continue;
        if (parts.length === 3) {
            if (/^readme\.md$/i.test(parts[2])) continue;
            agentUnits.add(`${parts[1]}/${parts[2].replace(/\.[^.]+$/, '')}`);
        } else {
            agentUnits.add(`${parts[1]}/${parts[2]}`);
        }
    }

    const index = fs.readFileSync(path.join(repoRoot, 'tests/fixtures/generated/agent-index.md'), 'utf8');
    const header = index.match(/(\d+) agent specifications across (\d+) domains/);
    assert.ok(header, 'generated agent index is missing its count header');

    return {
        skills: skills.length,
        mcpProtocols: mcpProtocols.size,
        agentUnits: agentUnits.size,
        specifications: Number(header[1]),
        domains: Number(header[2])
    };
}

test('README inventory matches the generated index and the website KPI counter', () => {
    const counts = inventory();
    const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
    const boltSpecs = walk('agents/coding/bolt').filter((file) => file.endsWith('.md') && !file.endsWith('/compliance.md'));
    const extraBolt = Math.max(0, boltSpecs.length - 1);
    const jsonCompanions = fs.existsSync(path.join(repoRoot, 'agents/guardian/jailbreak-monitor-agent.json')) ? 1 : 0;
    const markdownSkills = counts.skills - 1;

    assert.equal(counts.agentUnits, counts.specifications - extraBolt + jsonCompanions);
    assert.match(readme, new RegExp(`${counts.specifications} AI agent specifications across ${counts.domains} domains`));
    assert.match(readme, new RegExp(`${counts.skills} skills — ${markdownSkills} markdown skills plus the model-fusion-consensus definition pack`));
    assert.match(readme, new RegExp(`${counts.mcpProtocols} MCP protocol definitions`));
    assert.match(
        readme,
        new RegExp(`shows ${counts.agentUnits} agents, ${counts.skills} skills and ${counts.mcpProtocols} MCP protocols`)
    );
    assert.match(
        readme,
        new RegExp(`${counts.specifications} files, minus the ${extraBolt} extra Bolt variants, plus the JSON companion, is ${counts.agentUnits}`)
    );
});

test('README leads with the framework and does not pin a retired Gemini id', () => {
    const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');

    assert.match(readme, /open agent framework/);
    assert.match(readme, /40-hour NoéMI Accelerator/);
    assert.match(readme, /hackathons/);
    assert.doesNotMatch(readme, /workshop series/i);
    assert.doesNotMatch(readme, /training program/i);
    assert.doesNotMatch(readme, /Gemini 3\.6 Flash/);
    assert.match(readme, /resolve-gemini-model\.js/);
    assert.match(readme, /first task is administrative/);
    assert.match(readme, /Safe by default/);
});
