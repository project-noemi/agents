const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
    INVENTORY_BEGIN,
    INVENTORY_END,
    collectInventory,
    extractReadmeInventory,
    readmeWithInventory,
    renderInventory,
    renderReadmeInventory
} = require('../scripts/readme_inventory');

const repoRoot = path.join(__dirname, '..');

function writeFile(root, relativePath, content) {
    const fullPath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content);
}

test('README inventory block matches the builder', () => {
    const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
    const expected = renderReadmeInventory(repoRoot);
    assert.equal(
        extractReadmeInventory(readme),
        expected,
        'README inventory block drifted. Run `npm run generate` (node scripts/generate_all.js). Do not hand-edit the counts.'
    );
});

test('panel units reconcile to the specification index', () => {
    const inventory = collectInventory(repoRoot);
    assert.equal(
        inventory.agentUnits,
        inventory.specifications - inventory.extraVariantFiles + inventory.indexSkippedUnits
    );
    assert.equal(inventory.skills, inventory.markdownSkills + inventory.definitionPacks.length);
    const rendered = renderInventory(inventory);
    assert.match(rendered, new RegExp(`\\* ${inventory.specifications} AI agent specifications`));
    assert.match(rendered, new RegExp(`is ${inventory.agentUnits} panel units\\.`));
});

test('a folder of variants is one panel unit, and the sentence names every such folder', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'noemi-inventory-'));
    writeFile(root, 'agents/coding/one.md', '# One\n');
    writeFile(root, 'agents/coding/bolt/core.md', '# Bolt\n');
    writeFile(root, 'agents/coding/bolt/go.md', '# Bolt Go\n');
    writeFile(root, 'agents/coding/bolt/compliance.md', '# Guidance\n');
    writeFile(root, 'agents/coding/other/a.md', '# A\n');
    writeFile(root, 'agents/coding/other/b.md', '# B\n');
    writeFile(root, 'agents/guardian/jailbreak-monitor-agent.json', '{}\n');
    writeFile(root, 'skills/SKILL_TEMPLATE.md', '# Template\n');
    writeFile(root, 'skills/security/pii-scan.md', '# Scan\n');
    writeFile(root, 'skills/model-fusion-consensus/definition.json', '{}\n');
    writeFile(root, 'mcp-protocols/github.md', '# GitHub\n');
    writeFile(root, 'mcp-protocols/local-inference-mcp.json', '{}\n');

    const inventory = collectInventory(root);
    assert.equal(inventory.specifications, 5);
    assert.equal(inventory.agentUnits, 4);
    assert.equal(inventory.extraVariantFiles, 2);
    assert.equal(inventory.indexSkippedUnits, 1);
    assert.equal(inventory.markdownSkills, 1);
    assert.deepEqual(inventory.definitionPacks, ['model-fusion-consensus']);
    assert.equal(inventory.skills, 2);
    assert.deepEqual(inventory.mcpSlugs, ['github']);
    assert.equal(
        inventory.agentUnits,
        inventory.specifications - inventory.extraVariantFiles + inventory.indexSkippedUnits
    );

    const rendered = renderInventory(inventory);
    assert.match(rendered, /agents\/coding\/bolt\//);
    assert.match(rendered, /agents\/coding\/other\//);
    assert.match(rendered, /minus 2 extra variant files/);
    assert.match(rendered, /agents\/guardian\/jailbreak-monitor-agent\.json/);
    assert.match(rendered, /agents\/coding\/bolt\/compliance\.md/);
    assert.doesNotMatch(rendered, /minus the 2 extra Bolt/);
});

test('rewriting the inventory region is idempotent and leaves the surrounding prose', () => {
    const readme = `Intro stays.\n\n${INVENTORY_BEGIN}\nold counts\n${INVENTORY_END}\n* Governance frameworks aligned with the rest of the page.\n`;
    const once = readmeWithInventory(readme, 'generated body');
    const twice = readmeWithInventory(once, 'generated body');
    assert.equal(twice, once);
    assert.equal(extractReadmeInventory(once), 'generated body');
    assert.match(once, /^Intro stays\.\n\n/);
    assert.match(once, /\n\* Governance frameworks aligned with the rest of the page\.\n$/);
});
