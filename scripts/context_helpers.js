const fs = require('fs');
const path = require('path');

const REQUIRED_AGENT_SECTIONS = [
    'Role',
    'Tone',
    'Capabilities',
    'Mission',
    'Rules & Constraints',
    'Data Inventory',
    'Boundaries',
    'Workflow',
    'External Tooling Dependencies',
    'Audit Log'
];

const REQUIRED_SKILL_SECTIONS = [
    'Purpose',
    'Inputs',
    'Procedure',
    'Outputs',
    'Data Inventory',
    'Rules & Constraints (4D Diligence)',
    'Boundaries',
    'Audit Log'
];

const REQUIRED_GLOBAL_SECTIONS = [
    '🔐 Secrets & Configuration',
    '🛡 Error Handling and Resilience',
    '🚀 Execution Patterns',
    '🛠 Local Development & Authentication',
    '📝 Coding Standards'
];

const REQUIRED_TEMPLATE_MARKERS = [
    'GLOBAL_MANDATES',
    'AGENT_INDEX',
    'VALUE_LENS_INJECTIONS',
    'OPERATING_PROFILE_INJECTIONS',
    'SKILLS_INJECTIONS',
    'MCP_INJECTIONS'
];

// CLAUDE.md and GEMINI.md are generated pointers, not injected catalogs
// (Decision [2026-09-22-0001]). Hosts that honor `@path` includes load AGENTS.md.
const CONTEXT_POINTER = '@AGENTS.md\n';

function parseCliArgs(argv) {
    let configOverride = null;

    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        if (arg.startsWith('--config=')) {
            configOverride = arg.slice('--config='.length);
        } else if (arg === '--config') {
            configOverride = argv[index + 1] || null;
            index += 1;
        }
    }

    return { configOverride };
}

function readJson(filePath) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readConfig(defaultConfigPath, configOverride) {
    const resolvedConfigPath = configOverride
        ? path.resolve(process.cwd(), configOverride)
        : defaultConfigPath;

    if (!fs.existsSync(resolvedConfigPath)) {
        throw new Error(`Config file not found: ${resolvedConfigPath}`);
    }

    const config = readJson(resolvedConfigPath);
    const activeMcps = config.active_mcps || [];
    const activeSkills = config.active_skills || [];

    if (!Array.isArray(activeMcps)) {
        throw new Error(`active_mcps in ${resolvedConfigPath} must be an array.`);
    }

    if (!Array.isArray(activeSkills)) {
        throw new Error(`active_skills in ${resolvedConfigPath} must be an array.`);
    }

    return {
        config: resolvedConfigPath,
        activeMcps,
        activeSkills
    };
}

function injectBetween(content, startTag, endTag, payload) {
    const startIndex = content.indexOf(startTag);
    const endIndex = content.indexOf(endTag);

    if (startIndex === -1 || endIndex === -1) {
        throw new Error(`Template markers not found: ${startTag} / ${endTag}`);
    }

    const pre = content.slice(0, startIndex + startTag.length);
    const post = content.slice(endIndex);
    return `${pre}\n${payload}\n${post}`;
}

function extractBetweenMarkers(content, markerName) {
    const startTag = `<!-- ${markerName}_START -->`;
    const endTag = `<!-- ${markerName}_END -->`;
    const startIndex = content.indexOf(startTag);
    const endIndex = content.indexOf(endTag);

    if (startIndex === -1 || endIndex === -1) {
        throw new Error(`Marker pair not found: ${startTag} / ${endTag}`);
    }

    return content.slice(startIndex + startTag.length, endIndex).trim();
}

function extractTopLevelSections(markdown) {
    const headingRegex = /^#\s+(.+)$/gm;
    const matches = [...markdown.matchAll(headingRegex)];
    const sections = [];

    for (let index = 0; index < matches.length; index += 1) {
        const match = matches[index];
        const nextMatch = matches[index + 1];
        const title = match[1].trim();
        const bodyStart = match.index + match[0].length;
        const bodyEnd = nextMatch ? nextMatch.index : markdown.length;
        sections.push({
            title,
            body: markdown.slice(bodyStart, bodyEnd).trim()
        });
    }

    return sections;
}

function buildGlobalMandates(agentsMdPath) {
    if (!fs.existsSync(agentsMdPath)) {
        throw new Error(`AGENTS.md not found: ${agentsMdPath}`);
    }

    const content = fs.readFileSync(agentsMdPath, 'utf8');
    const sections = extractTopLevelSections(content);
    const titles = sections.map((section) => section.title);
    const missing = REQUIRED_GLOBAL_SECTIONS.filter((title) => !titles.includes(title));

    if (missing.length > 0) {
        throw new Error(`AGENTS.md is missing required top-level sections: ${missing.join(', ')}`);
    }

    return sections
        .map((section) => `## ${section.title}\n${section.body}\n`)
        .join('\n')
        .trim();
}

/** The first paragraph of a Markdown block, with its line breaks folded into spaces. */
function firstParagraph(markdown) {
    return markdown.trim().split(/\n\s*\n/)[0].replace(/\s*\n\s*/g, ' ');
}

function discoverAgents(baseDir, prefix = '') {
    const agents = [];

    if (!fs.existsSync(baseDir)) {
        return agents;
    }

    const entries = fs.readdirSync(baseDir, { withFileTypes: true })
        .sort((left, right) => left.name.localeCompare(right.name));

    for (const entry of entries) {
        const fullPath = path.join(baseDir, entry.name);
        if (entry.isDirectory()) {
            agents.push(...discoverAgents(fullPath, path.join(prefix, entry.name)));
            continue;
        }

        if (!entry.name.endsWith('.md')) {
            continue;
        }

        // compliance.md sits beside a persona as review guidance. It is not an agent.
        if (entry.name === 'compliance.md') {
            continue;
        }

        const relativePath = path.join(prefix, entry.name);
        const content = fs.readFileSync(fullPath, 'utf8');
        const titleMatch = content.match(/^#\s+(.+)/m);
        const roleMatch = content.match(/## Role\s*\n([\s\S]*?)(?=\n## |\n$)/);
        const title = titleMatch ? titleMatch[1].trim() : entry.name.replace('.md', '');
        
        // The full first paragraph of `## Role` (AGENTS.md, "Agent Index Richness").
        // Not the first sentence: a sentence split cuts "Next.js" to "Next.".
        const role = roleMatch ? firstParagraph(roleMatch[1]) : '';

        agents.push({
            path: `agents/${relativePath}`,
            title,
            role,
            domain: prefix.split(path.sep)[0] || 'root'
        });
    }

    return agents;
}

/**
 * `linkBase`, when given, renders each spec path as a link relative to the file
 * the index is written into; without it, paths stay plain code spans.
 */
function buildAgentIndex(agents, { linkBase } = {}) {
    if (agents.length === 0) {
        return '<!-- No agent specifications discovered. -->';
    }

    const byDomain = {};
    for (const agent of agents) {
        if (!byDomain[agent.domain]) {
            byDomain[agent.domain] = [];
        }
        byDomain[agent.domain].push(agent);
    }

    let output = '## Agent Index\n\n';
    output += `${agents.length} agent specifications across ${Object.keys(byDomain).length} domains:\n\n`;
    output += '| Domain | Agent | Role | Spec File |\n';
    output += '|--------|-------|------|-----------|\n';

    for (const domain of Object.keys(byDomain).sort()) {
        for (const agent of byDomain[domain]) {
            const role = agent.role ? agent.role.replace(/\|/g, '\\|') : '';
            const spec = linkBase === undefined ? `\`${agent.path}\`` : `[\`${agent.path}\`](${linkBase}${agent.path})`;
            output += `| ${domain} | ${agent.title} | ${role} | ${spec} |\n`;
        }
    }

    output += '\nRead the relevant agent specification before performing domain-specific tasks.\n';
    return output;
}

const AGENT_INDEX_DOC = 'docs/AGENT_INDEX.md';

/**
 * The committed, browsable form of the Agent Index. Generated context files are
 * `@AGENTS.md` pointers (Decision [2026-09-22-0001]) and no longer carry the
 * index, so this file is where a person, or a repository that vendors this
 * library, finds it.
 */
function buildAgentIndexDocument(agents) {
    const index = buildAgentIndex(agents, { linkBase: '../' }).replace(/^## Agent Index\n\n/, '');
    return '# Agent Index\n\n'
        + '<!-- Generated by scripts/generate_all.js from the `## Role` section of each spec in agents/. Do not edit by hand. -->\n\n'
        + index;
}

// ---------------------------------------------------------------------------
// Summary-injection helpers
//
// Generated context files inject SUMMARIES plus a pointer to the source spec,
// not full bodies. Full-body injection made CLAUDE.md ~110k chars (~27.6k
// tokens resident in every session) — 2.7x the size at which Claude Code warns
// about oversized memory files — while the Dynamic Persona Protocol already
// instructs agents to read specs on demand, so the bodies were paid for twice.
// The one deliberate exception is INLINE_FULL_PROTOCOLS below.
// ---------------------------------------------------------------------------

/**
 * Body of the first `##`–`####` section whose heading matches `headingName`
 * (case-insensitive), up to the next heading of the same or higher level.
 */
function extractSectionBody(markdown, headingName) {
    const headingRegex = /^(#{2,4})\s+(.+)$/gm;
    const matches = [...markdown.matchAll(headingRegex)];
    for (let index = 0; index < matches.length; index += 1) {
        if (matches[index][2].trim().toLowerCase() !== headingName.toLowerCase()) {
            continue;
        }
        const level = matches[index][1].length;
        const bodyStart = matches[index].index + matches[index][0].length;
        let bodyEnd = markdown.length;
        for (let next = index + 1; next < matches.length; next += 1) {
            if (matches[next][1].length <= level) {
                bodyEnd = matches[next].index;
                break;
            }
        }
        return markdown.slice(bodyStart, bodyEnd).trim();
    }
    return '';
}

/**
 * Leading sentences of the first paragraph, up to ~`budget` characters.
 * Deterministic on purpose: fixtures pin the generated output, so the same
 * input must always summarize identically.
 */
function firstSentences(text, budget = 240) {
    const paragraph = text.split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim();
    if (paragraph.length <= budget) {
        return paragraph;
    }
    // Split only on punctuation FOLLOWED BY whitespace. A match-based split
    // (`[^.!?]+[.!?]+\s`) silently drops leading text when a sentence carries
    // internal dots — `YYYY.MM.DD` in release-herald's Purpose surfaced as a
    // summary starting mid-word ("DD` releases...").
    const sentences = paragraph.split(/(?<=[.!?])\s+/);
    let output = '';
    for (const sentence of sentences) {
        if (output && `${output} ${sentence}`.length > budget) {
            break;
        }
        output = output ? `${output} ${sentence}` : sentence;
    }
    // Hard cap for a first sentence with no usable break: bounded beats huge.
    if (output.length > budget * 2) {
        output = `${output.slice(0, budget * 2).trim()}…`;
    }
    return output;
}

function buildSkillsSection(activeSkills, skillsDir) {
    if (activeSkills.length === 0) {
        return '<!-- No active skills configured in mcp.config.json -->';
    }

    let output = '## Active Skills\n\n';
    output += `${activeSkills.length} reusable skills available. Agents reference these in their Workflow sections.\n`;
    output += 'Summaries only: **read the full skill spec before executing it** — the Procedure, Boundaries, and Refusal Criteria that govern execution live in the spec, not here.\n';
    output += 'All skills, always: adhere to the defined Boundaries and **never exceed authorized tool usage**; each skill\'s hard gates (`Ask First` / `Never`) are reproduced below verbatim.\n';

    for (const skill of activeSkills) {
        const skillFile = path.join(skillsDir, `${skill}.md`);
        if (!fs.existsSync(skillFile)) {
            output += `\n### ${skill}\n\n> Warning: Skill file missing - skills/${skill}.md\n`;
            continue;
        }
        const content = fs.readFileSync(skillFile, 'utf8');
        const titleMatch = content.match(/^#\s+(.+)/m);
        const title = titleMatch ? titleMatch[1].trim() : skill;
        const purpose = firstSentences(extractSectionBody(content, 'Purpose'));
        output += `\n### ${title}\n\n`;
        output += `- **Spec:** \`skills/${skill}.md\`\n`;
        if (purpose) {
            output += `- **Purpose:** ${purpose}\n`;
        }
        // The skill's hard gates stay resident: Ask First (human-approval
        // gates) and Never (prohibitions) from ## Boundaries, verbatim.
        // Everything else in the spec is loaded on demand; these must not be.
        const boundaries = extractSectionBody(content, 'Boundaries');
        for (const line of boundaries.split('\n')) {
            const trimmed = line.trim();
            if (/^-\s+\*\*(Ask First|Never):\*\*/.test(trimmed)) {
                output += `${trimmed}\n`;
            }
        }
    }

    return output.trim();
}

function toTitleCase(value) {
    return value
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

function buildFrameworkSection(frameworkDir, headingLabel, sectionIntro, includeProhibitions = false) {
    if (!fs.existsSync(frameworkDir)) {
        return `<!-- Framework directory not found: ${path.basename(frameworkDir)} -->`;
    }

    const entries = fs.readdirSync(frameworkDir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
        // Exclude templates and READMEs so the injected payload only contains
        // operational framework definitions, not scaffolding docs.
        .filter((entry) => !entry.name.endsWith('_TEMPLATE.md'))
        .filter((entry) => entry.name.toLowerCase() !== 'readme.md')
        .sort((left, right) => left.name.localeCompare(right.name));

    if (entries.length === 0) {
        return `<!-- No ${headingLabel.toLowerCase()} defined in ${path.basename(frameworkDir)}/ -->`;
    }

    let output = `## ${headingLabel}\n\n${sectionIntro}\n`;
    output += 'Summaries only: **read the full spec before applying one** — success criteria, blind-spot registers, and audit requirements live in the spec, not here.\n';

    const dirName = path.basename(frameworkDir);
    for (const entry of entries) {
        const filePath = path.join(frameworkDir, entry.name);
        const content = fs.readFileSync(filePath, 'utf8');
        const titleMatch = content.match(/^#\s+(.+)/m);
        const title = titleMatch ? titleMatch[1].trim() : entry.name.replace('.md', '');

        // Metadata bullets worth keeping resident: the identifier and status
        // (lenses) — enough to select a lens without loading it.
        const metadata = extractSectionBody(content, 'Lens Metadata')
            || extractSectionBody(content, 'Profile Metadata');
        const idMatch = metadata.match(/\*\*Lens ID:\*\*\s*(`[^`]+`)/);
        const statusMatch = metadata.match(/\*\*Status:\*\*\s*(`[^`]+`)/);
        const purpose = firstSentences(extractSectionBody(content, 'Purpose'));
        const question = firstSentences(extractSectionBody(content, 'Core Success Question'), 300);

        output += `\n### ${title}\n\n`;
        output += `- **Spec:** \`${dirName}/${entry.name}\`\n`;
        if (idMatch || statusMatch) {
            const bits = [];
            if (idMatch) bits.push(`**Lens ID:** ${idMatch[1]}`);
            if (statusMatch) bits.push(`**Status:** ${statusMatch[1]}`);
            output += `- ${bits.join(' · ')}\n`;
        }
        if (purpose) {
            output += `- **Purpose:** ${purpose}\n`;
        }
        if (question) {
            output += `- **Core Success Question:** ${question}\n`;
        }
        // Lenses are exempt: their hard constraints are structured (tables,
        // "Not willing to sacrifice" lists) rather than keyword-marked, bind
        // only at deliberate lens application, and the keyword pull returned
        // Purpose echoes rather than rules. Profiles carry ambient behavioral
        // rules ("Never write secrets to ... user-facing output") that must
        // stay resident.
        if (includeProhibitions) {
            for (const rule of extractProhibitionParagraphs(content)) {
                output += `\n${blockquote(rule)}\n`;
            }
        }
    }

    return output.trim();
}

/**
 * Protocols whose FULL body stays inline in generated context.
 *
 * `github` is deliberately not summarized: it carries the machine-identity PR
 * authorship rules and the develop-only merge flow — the operational safety
 * contract for the fleet's own workflow. Safety-critical prohibitions must
 * stay always-loaded; a pointer that might not be followed is not a control
 * (Decision [2026-08-01-0002] context).
 */
const INLINE_FULL_PROTOCOLS = ['github'];

/**
 * Remove fenced code blocks before rule extraction. A fenced example that
 * quotes a CRITICAL or "Do not" phrase is illustration, not a rule — without
 * this it would be re-emitted verbatim (mangled onto one line, stray backticks
 * included) as a safety blockquote in every generated context file.
 */
function stripFencedBlocks(markdown) {
    return markdown.replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '');
}

/**
 * Paragraphs carrying a hard rule: a **CRITICAL:** marker, or a "Do not" /
 * "Never" prohibition. These stay verbatim in generated context even when the
 * rest of the document is summarized — lazy-loading a "never do X" rule behind
 * a pointer that might not be followed is not a control. The adversarial
 * verification of this change found exactly that: protocols carry
 * must-not-class rules ("Do not overwrite existing content", "do not attempt
 * to bypass" a paywall) that are not CRITICAL-marked, so a CRITICAL-only
 * filter silently lazy-loaded them.
 */
function extractProhibitionParagraphs(markdown) {
    return stripFencedBlocks(markdown)
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter((paragraph) => paragraph.includes('**CRITICAL:**')
            || /\b[Dd]o not\b|\bNever\b/.test(paragraph))
        .map((paragraph) => paragraph
            // A rule heading sits on the line above its body in the source
            // files; keep the rule text, not a heading inside a quote.
            .split('\n')
            .filter((line) => !/^#{1,6}\s/.test(line.trim()))
            .join('\n')
            .trim())
        .filter((paragraph) => paragraph.length > 0);
}

/** Line-preserving blockquote, so multi-bullet rule blocks stay readable. */
function blockquote(paragraph) {
    return paragraph
        .split('\n')
        .map((line) => `> ${line}`.trimEnd())
        .join('\n');
}

function buildMcpSection(activeMcps, protocolsDir) {
    if (activeMcps.length === 0) {
        return '<!-- No active MCPs configured in mcp.config.json -->';
    }

    for (const required of INLINE_FULL_PROTOCOLS) {
        if (!activeMcps.includes(required)) {
            console.warn(`WARNING: '${required}' is in INLINE_FULL_PROTOCOLS but not in active_mcps — its always-loaded safety contract will be missing from generated context.`);
        }
    }

    let output = '## Active MCP Protocols\n\n';
    output += 'The following MCP integrations are active. Summaries below carry each protocol\'s hard rules (CRITICAL / "Do not" / "Never") verbatim; the full protocol file is the operative contract — **read it before first use of that MCP in a session.**\n';

    for (const mcp of activeMcps) {
        const protocolFile = path.join(protocolsDir, `${mcp}.md`);
        output += `\n### ${toTitleCase(mcp)} Protocol\n\n`;

        if (!fs.existsSync(protocolFile)) {
            output += `> Warning: Protocol file missing - mcp-protocols/${mcp}.md\n`;
            continue;
        }

        const content = fs.readFileSync(protocolFile, 'utf8');

        if (INLINE_FULL_PROTOCOLS.includes(mcp)) {
            output += `${content.trim()}\n`;
            continue;
        }

        output += `- **Protocol:** \`mcp-protocols/${mcp}.md\`\n`;
        for (const rule of extractProhibitionParagraphs(content)) {
            output += `\n${blockquote(rule)}\n`;
        }
    }

    return output.trim();
}

function extractAgentHeadings(content) {
    return [...content.matchAll(/^#{2,3}\s+(.+)$/gm)].map((match) => match[1].trim());
}

function discoverSkills(baseDir) {
    const skills = [];

    if (!fs.existsSync(baseDir)) {
        return skills;
    }

    function walk(dir) {
        const entries = fs.readdirSync(dir, { withFileTypes: true })
            .sort((left, right) => left.name.localeCompare(right.name));

        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                walk(fullPath);
                continue;
            }
            if (!entry.name.endsWith('.md') || entry.name === 'SKILL_TEMPLATE.md') {
                continue;
            }
            skills.push({ path: fullPath });
        }
    }

    walk(baseDir);
    return skills;
}


// ---------------------------------------------------------------------------
// skills-dist: public SKILL.md distribution surface (skills.sh ecosystem)
//
// The NoéMI skill format stays canonical; skills-dist/<slug>/SKILL.md is a
// GENERATED artifact, byte-determined by skills/ + AGENTS.md. The same builder
// runs in generate_all.js (to write) and audit-repo.js (to verify in-memory),
// so the two can never drift. Nothing here may be time- or locale-dependent.
// ---------------------------------------------------------------------------

/** Public coordinates for rewritten links and provenance. `main` on purpose:
 *  installers copy files out of the release-train-promoted branch. */
const SKILL_DIST_REPO_URL = 'https://github.com/project-noemi/agents';
const SKILL_DIST_REF = 'main';
// SPDX identifier stamped into artifact frontmatter (agentskills.io `license`
// field) and interpolated into the provenance blockquote.
const SKILL_DIST_LICENSE = 'FSL-1.1-Apache-2.0';
// Prose marker that must appear at the top of LICENSE for each identifier the
// catalogue may stamp. buildSkillsDist refuses to build when the current
// identifier has no registered marker, or when the marker is absent from the
// LICENSE text — structurally coupling the frontmatter claim to the licence
// on disk so the two cannot drift apart.
const SKILL_DIST_LICENSE_MARKERS = {
    'FSL-1.1-Apache-2.0': /Functional Source License, Version 1\.1, Apache 2\.0/
};

/** AGENTS.md sections that travel with every published skill. A foreign
 *  agent has none of this repository's generated context, so the SecretOps
 *  and error-handling/audit mandates must ride in the artifact itself. */
const SKILL_DIST_MANDATE_SECTIONS = [
    '🔐 Secrets & Configuration',
    '🛡 Error Handling and Resilience'
];

/** Double-quoted YAML scalar — registry frontmatter parsers are strict. */
function yamlQuote(value) {
    return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

/**
 * Rewrite repo-relative markdown links to absolute GitHub URLs pinned to
 * `main`. An installed SKILL.md lives in a stranger's agent config; a relative
 * link there dangles — the execution-drift failure the Referential Integrity
 * standard exists to prevent. External URLs, anchors, mailto:, and data: are
 * untouched, and a path that escapes the repository root is left as-is rather
 * than guessed at.
 */
function rewriteRelativeLinks(markdown, sourceRelPath) {
    const sourceDir = path.posix.dirname(sourceRelPath.split(path.sep).join('/'));
    return markdown.replace(/\]\(([^)\s]+)((?:\s+"[^"]*")?)\)/g, (match, target, title) => {
        if (/^(https?:|mailto:|data:|#)/i.test(target)) {
            return match;
        }
        const [rawPath, ...anchorParts] = target.split('#');
        const anchor = anchorParts.length > 0 ? `#${anchorParts.join('#')}` : '';
        const resolved = rawPath.startsWith('/')
            ? path.posix.normalize(rawPath.slice(1))
            : path.posix.normalize(path.posix.join(sourceDir, rawPath));
        if (resolved.startsWith('..')) {
            return match;
        }
        return `](${SKILL_DIST_REPO_URL}/blob/${SKILL_DIST_REF}/${resolved}${anchor}${title})`;
    });
}

/**
 * Demote headings by `levels` so injected sections nest correctly: a mandate
 * section title moves H1→H3, so its own H2 subsections must move H2→H4 to
 * remain its children rather than becoming its siblings. Capped at H6.
 */
function demoteHeadings(markdown, levels = 1) {
    return markdown.replace(/^(#{1,5})(\s)/gm, (match, hashes, space) => {
        const depth = Math.min(hashes.length + levels, 6);
        return `${'#'.repeat(depth)}${space}`;
    });
}

/**
 * Agent Skills description: what the skill does *and* when to use it
 * (agentskills.io, max 1024 characters).
 */
function skillDistDescription(content, sourceRelPath) {
    const purpose = firstSentences(extractSectionBody(content, 'Purpose'));
    if (!purpose) {
        throw new Error(`${sourceRelPath}: no Purpose section to derive a description from.`);
    }
    let description = purpose.trim();
    if (!/use when/i.test(description)) {
        description = `${description.replace(/\.$/, '')}. Use when the task matches this skill's Purpose and Inputs.`;
    }
    if (description.length > 1024) {
        description = `${description.slice(0, 1021)}...`;
    }
    return description;
}

function skillDistMandatesMarkdown(mandateSections) {
    const mandates = mandateSections
        .map((section) => `## ${section.title}\n\n${demoteHeadings(section.body, 1).trim()}`)
        .join('\n\n');
    return [
        '# Global Mandates',
        '',
        'These repository-wide mandates travel with the skill and bind regardless of',
        'the host agent\'s own context. Load this file before executing the skill.',
        '',
        mandates,
        ''
    ].join('\n');
}

/**
 * Compose one SKILL.md from a canonical skill spec.
 * Layout: frontmatter → provenance/governance blockquote → canonical H1 →
 * pointer to references/mandates.md (progressive disclosure) → remainder of
 * the canonical body, links rewritten.
 */
function buildSkillDistFile({ slug, content, sourceRelPath, mandateSections }) {
    const description = skillDistDescription(content, sourceRelPath);

    const rewritten = rewriteRelativeLinks(content.trim(), sourceRelPath);
    const titleMatch = rewritten.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : slug;
    const afterTitle = titleMatch
        ? rewritten.slice(rewritten.indexOf(titleMatch[0]) + titleMatch[0].length).trim()
        : rewritten;

    const sourceUrl = `${SKILL_DIST_REPO_URL}/blob/${SKILL_DIST_REF}/${sourceRelPath.split(path.sep).join('/')}`;

    const skillMd = [
        '---',
        `name: ${slug}`,
        `description: ${yamlQuote(description)}`,
        `license: ${SKILL_DIST_LICENSE}`,
        'metadata:',
        '  author: project-noemi',
        `  governance: ${yamlQuote('NoéMI 4D')}`,
        '---',
        '',
        '> **Governance: NoéMI 4D** — this skill ships with Refusal Criteria, hard',
        '> `Ask First` / `Never` gates, and an audit-log contract, and passed',
        '> cross-model review before publication.',
        '>',
        `> **Generated file — do not edit.** Built from [\`${sourceRelPath.split(path.sep).join('/')}\`](${sourceUrl})`,
        `> in [project-noemi/agents](${SKILL_DIST_REPO_URL}) by \`node scripts/generate_all.js\`.`,
        '>',
        '> **License:** Functional Source License, Version 1.1, Apache 2.0 Future',
        `> License (${SKILL_DIST_LICENSE}) — see [LICENSE](${SKILL_DIST_REPO_URL}/blob/${SKILL_DIST_REF}/LICENSE)`,
        '> before redistribution or commercial use.',
        '',
        `# ${title}`,
        '',
        '## Global Mandates',
        '',
        'Before executing this skill, read [references/mandates.md](references/mandates.md).',
        'Those SecretOps and error-handling rules bind regardless of the host agent\'s context.',
        '',
        afterTitle,
        ''
    ].join('\n');

    return {
        skillMd,
        mandatesMd: skillDistMandatesMarkdown(mandateSections)
    };
}

/** Placeholder marker that disqualifies a skill from publication. */
const SKILL_DIST_PLACEHOLDER = /\bTBD\b/;

// Substantive Compliance (CLAUDE.md · Coding Standards): a line whose entire
// content is a filler word — optionally as a bulleted, bold-labelled value —
// marks a mandatory section as unfinished even when it avoids the literal
// "TBD". Anchored to the whole line so prose that merely mentions the word
// (e.g. pii-scan's "typed placeholders") never matches.
const PLACEHOLDER_FILLER_LINE = /^\s*(?:[-*]\s+)?(?:\*\*[^*\n]+\*\*[:.]?\s*)?(TODO|FIXME|placeholder)\.?\s*$/im;

/**
 * Scan the named mandatory sections of a persona/skill spec for placeholder
 * content (Decision [2026-08-18-0002]). Shares SKILL_DIST_PLACEHOLDER with
 * the skills-dist builder so the audit gate and the publication withhold can
 * never disagree about what counts as a placeholder.
 *
 * Heading matching mirrors scripts/audit-repo.js: case-insensitive, and a
 * parenthesised suffix is tolerated ("Rules & Constraints (4D Diligence)"
 * satisfies "Rules & Constraints" per Decision [2026-07-05-0010]). Fenced
 * code blocks are stripped before scanning — the canonical Audit Log JSON
 * skeleton ("task": "...") is the mandated shape, not a placeholder.
 *
 * @param {string} markdown Full spec content.
 * @param {string[]} sectionNames Mandatory section headings to scan.
 * @returns {{section: string, marker: string}[]} One entry per violating section.
 */
function findPlaceholderViolations(markdown, sectionNames) {
    const violations = [];
    const headings = [...markdown.matchAll(/^(#{2,4})\s+(.+)$/gm)];
    for (const name of sectionNames) {
        const nameLower = name.toLowerCase();
        for (let index = 0; index < headings.length; index += 1) {
            const headingLower = headings[index][2].trim().toLowerCase();
            if (headingLower !== nameLower && !headingLower.startsWith(`${nameLower} (`)) {
                continue;
            }
            const level = headings[index][1].length;
            const bodyStart = headings[index].index + headings[index][0].length;
            let bodyEnd = markdown.length;
            for (let next = index + 1; next < headings.length; next += 1) {
                if (headings[next][1].length <= level) {
                    bodyEnd = headings[next].index;
                    break;
                }
            }
            const body = markdown.slice(bodyStart, bodyEnd).replace(/```[\s\S]*?```/g, '');
            if (SKILL_DIST_PLACEHOLDER.test(body)) {
                violations.push({ section: headings[index][2].trim(), marker: 'TBD' });
            } else {
                const filler = body.match(PLACEHOLDER_FILLER_LINE);
                if (filler) {
                    violations.push({ section: headings[index][2].trim(), marker: filler[1] });
                }
            }
            break;
        }
    }
    return violations;
}

/**
 * Build every skills-dist artifact in memory, sorted by slug for determinism.
 * Slug = source basename; a collision between domains fails loudly rather
 * than letting one skill silently overwrite another.
 *
 * Returns { files, withheld }. A skill whose canonical spec still contains
 * placeholder content (TBD) is WITHHELD from publication rather than shipped:
 * the governance badge stamped on every artifact asserts real Refusal
 * Criteria and audit contracts, and stamping it onto a template would be a
 * false claim in a public file (found by the cross-model review of this very
 * pipeline). Filling the placeholders auto-publishes the skill on the next
 * generate — no pipeline change needed.
 */
function buildSkillsDist({ skillsDir, agentsMdPath, repoRoot }) {
    // The provenance blockquote stamps FSL-1.1-Apache-2.0 into every public
    // artifact. Verify the identifier against the ACTUAL license file at build
    // time: if the repository ever relicenses, generation fails loudly instead
    // of publishing a stale legal claim (review finding on this pipeline).
    const licenseMarker = SKILL_DIST_LICENSE_MARKERS[SKILL_DIST_LICENSE];
    if (!licenseMarker) {
        throw new Error(`No LICENSE prose marker is registered for '${SKILL_DIST_LICENSE}' — register one in SKILL_DIST_LICENSE_MARKERS before stamping it into skills-dist artifacts.`);
    }
    const licensePath = path.join(repoRoot, 'LICENSE');
    if (!fs.existsSync(licensePath)
        || !licenseMarker.test(fs.readFileSync(licensePath, 'utf8').slice(0, 500))) {
        throw new Error(`LICENSE no longer matches the ${SKILL_DIST_LICENSE} identifier stamped into skills-dist artifacts — update the provenance template before regenerating.`);
    }

    const sections = extractTopLevelSections(fs.readFileSync(agentsMdPath, 'utf8'));
    const mandateSections = SKILL_DIST_MANDATE_SECTIONS.map((title) => {
        const section = sections.find((candidate) => candidate.title === title);
        if (!section) {
            throw new Error(`AGENTS.md is missing the '${title}' section required by skills-dist.`);
        }
        return section;
    });

    const files = [];
    const withheld = [];
    const bySlug = new Map();
    for (const skill of discoverSkills(skillsDir)) {
        const slug = path.basename(skill.path, '.md');
        const sourceRelPath = path.relative(repoRoot, skill.path);
        if (bySlug.has(slug)) {
            throw new Error(`skills-dist slug collision: '${slug}' from ${sourceRelPath} and ${bySlug.get(slug)}.`);
        }
        bySlug.set(slug, sourceRelPath);

        const content = fs.readFileSync(skill.path, 'utf8');
        if (SKILL_DIST_PLACEHOLDER.test(content)) {
            withheld.push({
                slug,
                sourceRelPath,
                reason: 'contains placeholder content (TBD) in governed sections — fill it to publish'
            });
            continue;
        }

        const built = buildSkillDistFile({
            slug,
            content,
            sourceRelPath,
            mandateSections
        });
        files.push({
            slug,
            sourceRelPath,
            relPath: path.join('skills-dist', slug, 'SKILL.md'),
            content: built.skillMd
        });
        files.push({
            slug,
            sourceRelPath,
            relPath: path.join('skills-dist', slug, 'references', 'mandates.md'),
            content: built.mandatesMd
        });
    }

    return {
        files: files.sort((left, right) => (left.relPath < right.relPath ? -1 : left.relPath > right.relPath ? 1 : 0)),
        withheld: withheld.sort((left, right) => left.slug.localeCompare(right.slug))
    };
}

module.exports = {
    CONTEXT_POINTER,
    INLINE_FULL_PROTOCOLS,
    REQUIRED_AGENT_SECTIONS,
    REQUIRED_GLOBAL_SECTIONS,
    REQUIRED_SKILL_SECTIONS,
    REQUIRED_TEMPLATE_MARKERS,
    AGENT_INDEX_DOC,
    buildAgentIndex,
    buildAgentIndexDocument,
    buildFrameworkSection,
    buildGlobalMandates,
    buildMcpSection,
    buildSkillsSection,
    buildSkillsDist,
    buildSkillDistFile,
    discoverAgents,
    discoverSkills,
    extractAgentHeadings,
    extractBetweenMarkers,
    extractProhibitionParagraphs,
    extractSectionBody,
    extractTopLevelSections,
    findPlaceholderViolations,
    firstSentences,
    injectBetween,
    rewriteRelativeLinks,
    parseCliArgs,
    readConfig
};
