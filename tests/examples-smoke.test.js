const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const repoRoot = path.join(__dirname, '..');

function read(relativePath) {
    return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

test('docker env inventories use vault references instead of placeholder secrets', () => {
    const envFiles = [
        'examples/docker/.env.example',
        'examples/fleet-deployment/.env.example',
        'examples/gatekeeper-deployment/.env.example',
        'examples/video-automation-pod/.env.example'
    ];

    // Per Decision [2026-07-05-0007]: accept either 1Password (`op://`) or Infisical
    // (`infisical://`) vault-reference syntax so the multi-provider SecretOps mandate
    // in Requirement §5 is honored by the smoke suite.
    for (const envFile of envFiles) {
        const content = read(envFile);
        assert.doesNotMatch(content, /changeme/i, `${envFile} still contains insecure placeholder values`);
        assert.match(
            content,
            /(op:\/\/|infisical:\/\/)/,
            `${envFile} should contain vault-reference examples (op:// or infisical://)`
        );
    }
});

test('compose examples point to Fetch-on-Demand inventories', () => {
    const composeFiles = [
        'examples/docker/docker-compose.yml',
        'examples/fleet-deployment/docker-compose.yml',
        'examples/gatekeeper-deployment/docker-compose.yml'
    ];

    // Per Decision [2026-07-05-0007]: accept either `op run` (1Password) or
    // `infisical run` (Infisical) wrappers in Compose examples so the reference
    // stack does not silently punish Infisical adopters.
    for (const composeFile of composeFiles) {
        const content = read(composeFile);
        assert.match(
            content,
            /(op|infisical) run --env-file=.env.example -- docker compose up -d/,
            `${composeFile} should show a SecretOps run wrapper (op or infisical)`
        );
        assert.doesNotMatch(content, /--env-file=.env -- docker compose up -d/);
    }
});

test('gatekeeper deployment includes the signed dashboard ingest path', () => {
    const compose = read('examples/gatekeeper-deployment/docker-compose.yml');
    const entrypoint = read('examples/gatekeeper-deployment/entrypoint.sh');

    assert.match(compose, /dashboard-ingest:/);
    assert.match(compose, /DASHBOARD_API_URL=http:\/\/dashboard-ingest:8081\/api\/v1\/reports/);
    assert.match(entrypoint, /X-Signature-256/);
    assert.match(entrypoint, /retry_with_backoff/);
});

test('video watcher leaves Dropbox inputs retryable when manager execution fails', () => {
    const watcher = read('examples/video-automation-pod/dropbox_watcher.py');
    assert.match(watcher, /Leaving source files in Dropbox inbound for retry/);
    assert.match(watcher, /return False/);
});

test('Docker Agent Home guide connects the current example topologies', () => {
    const guide = read('docs/examples/docker-agent-home.md');
    assert.match(guide, /examples\/docker/);
    assert.match(guide, /examples\/fleet-deployment/);
    assert.match(guide, /examples\/gatekeeper-deployment/);
    assert.match(guide, /not a runtime or execution engine/i);
    assert.match(guide, /zero-to-first-agent\.md/);
    assert.match(guide, /node:24-alpine/);
});

test('beginner builder docs start with a safe local success before Docker', () => {
    const beginnerGuide = read('docs/examples/zero-to-first-agent.md');
    const builderGuide = read('docs/examples/builder-first-30-minutes.md');
    const readme = read('README.md');
    const platformGuide = read('docs/examples/cross-platform-kickstart.md');
    const macGuide = read('docs/examples/macos-linux-kickstart.md');
    const windowsGuide = read('docs/examples/windows-kickstart.md');
    const chromeOsGuide = read('docs/examples/chromeos-kickstart.md');

    assert.match(beginnerGuide, /read-only AI task against local repository content/i);
    assert.match(beginnerGuide, /does \*\*not\*\* require Docker/i);
    assert.match(beginnerGuide, /engineering agents in this repository/i);
    assert.match(beginnerGuide, /human approval before external action/i);
    assert.match(beginnerGuide, /cross-platform-kickstart\.md/);
    assert.match(beginnerGuide, /macos-linux-kickstart\.md/);
    assert.match(beginnerGuide, /windows-kickstart\.md/);
    assert.match(beginnerGuide, /chromeos-kickstart\.md/);
    assert.match(builderGuide, /phase-two Docker path/i);
    assert.match(builderGuide, /Decision Point: Pick The Docker Host Path/i);
    assert.match(builderGuide, /verify-env\.sh --mode=docker/);
    assert.match(builderGuide, /verify-env\.ps1 -Mode docker/i);
    assert.match(platformGuide, /Choose Your Workstation Path First/i);
    assert.match(platformGuide, /macos-linux-kickstart\.md/);
    assert.match(platformGuide, /windows-kickstart\.md/);
    assert.match(platformGuide, /chromeos-kickstart\.md/);
    assert.match(platformGuide, /curl -fsSL https:\/\/x\.ai\/cli\/install\.sh/);
    assert.match(platformGuide, /irm https:\/\/x\.ai\/cli\/install\.ps1/);
    assert.match(platformGuide, /verify-env\.sh --mode=grok/);
    assert.match(beginnerGuide, /curl -fsSL https:\/\/x\.ai\/cli\/install\.sh/);
    assert.match(beginnerGuide, /irm https:\/\/x\.ai\/cli\/install\.ps1/);
    assert.match(macGuide, /macOS or Linux/i);
    assert.match(macGuide, /bash scripts\/verify-env\.sh --mode=builder/i);
    assert.match(macGuide, /curl -fsSL https:\/\/x\.ai\/cli\/install\.sh/);
    assert.match(windowsGuide, /PowerShell/i);
    assert.match(windowsGuide, /powershell -ExecutionPolicy Bypass -File scripts\/verify-env\.ps1 -Mode builder/i);
    assert.match(windowsGuide, /irm https:\/\/x\.ai\/cli\/install\.ps1/);
    assert.match(windowsGuide, /You do \*\*not\*\* need WSL/i);
    assert.match(chromeOsGuide, /Linux development environment/i);
    assert.match(chromeOsGuide, /bash scripts\/verify-env\.sh --mode=builder/i);
    assert.match(chromeOsGuide, /curl -fsSL https:\/\/x\.ai\/cli\/install\.sh/);
    assert.match(chromeOsGuide, /verify-env\.sh --mode=grok/);
    assert.match(chromeOsGuide, /ChromeOS is often \*\*not\*\* the easiest place to start the Docker phase/i);
    assert.match(readme, /Coders \/ Deploy a loop/);
    assert.match(readme, /build-your-coding-loop\.md/);
});

test('coder quick start deploys an issue loop from a private company-agents copy', () => {
    const guide = read('docs/examples/build-your-coding-loop.md');
    const operator = read('coding-loop/README.md');
    assert.match(guide, /coder quick start/i);
    assert.match(guide, /coding-loop\/run\.js/);
    assert.match(guide, /CONDUCTOR_GH_TOKEN/);
    assert.match(guide, /newpush\/newpush-agents/);
    assert.match(guide, /zero-to-first-agent\.md/);
    assert.match(operator, /Build your own/);
    assert.match(operator, /CONDUCTOR_GH_TOKEN/);
});

test('template infrastructure is grouped under templates/context and the root no longer carries the old template files or stray n8n workflow folder', () => {
    const templatesReadme = read('templates/README.md');
    const geminiTemplate = read('templates/context/GEMINI.template.md');
    const claudeTemplate = read('templates/context/CLAUDE.template.md');

    assert.match(templatesReadme, /generated context templates/i);
    assert.equal(geminiTemplate, '@AGENTS.md\n');
    assert.equal(claudeTemplate, '@AGENTS.md\n');
    assert.ok(!fs.existsSync(path.join(repoRoot, 'GEMINI.template.md')));
    assert.ok(!fs.existsSync(path.join(repoRoot, 'CLAUDE.template.md')));
    assert.ok(!fs.existsSync(path.join(repoRoot, 'n8n')));
    assert.ok(fs.existsSync(path.join(repoRoot, 'examples/workflows/legacy/invoice-downloader-no-ai-no-key.json')));
});

test('secret management guide leads beginners through a local-first choice between Infisical and 1Password', () => {
    const guide = read('docs/tool-usages/secure-secret-management.md');

    assert.match(guide, /Beginner Quick Path: Local First/);
    assert.match(guide, /Infisical/);
    assert.match(guide, /1Password CLI/);
    assert.match(guide, /Secret Manager/);
    assert.match(guide, /Azure Key Vault/);
    assert.match(guide, /Migrate one workflow to Google Cloud or Azure/);
    assert.doesNotMatch(guide, /Google Secret Manager/);
    assert.doesNotMatch(guide, /Azure Secret Manager/);
    assert.match(guide, /repo-only, read-only tasks can start without secrets/i);
    assert.match(guide, /machine identities/i);
});

test('phase zero assessment kit separates security readiness from AI readiness and speaks in business-value terms', () => {
    const kit = read('docs/phase-zero-assessment/README.md');
    const security = read('docs/phase-zero-assessment/security-assessment.md');
    const readiness = read('docs/phase-zero-assessment/ai-readiness-assessment.md');
    const report = read('docs/phase-zero-assessment/report-template.md');
    const rubric = read('docs/phase-zero-assessment/readiness-rubric.md');
    const roadmap = read('docs/phase-zero-assessment/roadmap-template.md');

    assert.match(kit, /Security Assessment/);
    assert.match(kit, /AI Readiness Assessment/);
    assert.match(kit, /can we do this safely/i);
    assert.match(kit, /can we do this in a way that creates real business value/i);
    assert.match(security, /Can we begin this AI initiative safely/i);
    assert.match(security, /business owner/i);
    assert.match(readiness, /real business value/i);
    assert.match(readiness, /manage AI doing the task/i);
    assert.match(readiness, /more output/i);
    assert.match(readiness, /lower unit cost/i);
    assert.match(report, /Security readiness:/);
    assert.match(report, /AI readiness:/);
    assert.match(report, /Role Uplift And Operating Model Recommendation/);
    assert.match(rubric, /Overall recommendation:/);
    assert.match(rubric, /First pilot recommendation:/);
    assert.match(roadmap, /Security Track/);
    assert.match(roadmap, /AI Readiness Track/);
});

test('front-door docs frame NoeMI as productivity uplift rather than labor replacement', () => {
    const visualsIndex = read('docs/visuals/README.md');

    assert.match(visualsIndex, /lower unit cost on first-pass operational tasks/i);
});

test('Google Workspace docs separate Antigravity CLI, generic MCP, and n8n setup paths', () => {
    const gwsMachineSetup = read('docs/mcp-setup/gws-cli-machine-setup.md');
    const geminiQuickstart = read('docs/tool-usages/gemini-workspace-quickstart.md');
    const n8nQuickstart = read('docs/examples/n8n-google-workspace-quickstart.md');
    const genericGoogleSetup = read('docs/mcp-setup/google-workspace.md');
    const clientGuide = read('docs/mcp-setup/google-workspace-agentic-clients.md');
    const matrix = read('docs/mcp-setup/google-n8n-credential-matrix.md');

    assert.match(gwsMachineSetup, /gws auth setup/);
    assert.match(gwsMachineSetup, /gws auth login -s drive,gmail,sheets/);
    assert.match(gwsMachineSetup, /gws drive files list --params/);
    assert.match(gwsMachineSetup, /agy plugin install https:\/\/github\.com\/googleworkspace\/cli/);
    assert.match(gwsMachineSetup, /not an officially supported Google product/i);
    assert.match(gwsMachineSetup, /Claude Code/);
    assert.match(gwsMachineSetup, /Codex/);
    assert.match(gwsMachineSetup, /Grok Build/);
    assert.match(geminiQuickstart, /agy plugin install https:\/\/github\.com\/gemini-cli-extensions\/workspace/);
    assert.match(geminiQuickstart, /does \*\*not\*\* use the generic `GOOGLE_CLIENT_ID`/);
    assert.match(geminiQuickstart, /gws-cli-machine-setup\.md/);
    assert.match(n8nQuickstart, /uses \*\*n8n credentials\*\*, not Antigravity CLI \(`agy`\) Workspace plugins/i);
    assert.match(genericGoogleSetup, /generic Google Workspace MCP server pattern/i);
    assert.match(genericGoogleSetup, /Antigravity CLI \(`agy`\) with Workspace plugins or `gws`/i);
    assert.match(genericGoogleSetup, /n8n Google Workspace nodes/i);
    assert.match(clientGuide, /Shared Local Foundation: `gwscli`/);
    assert.match(clientGuide, /gws-cli-machine-setup\.md/);
    assert.match(matrix, /Antigravity CLI \(`agy`\) \+ Workspace plugin \/ `gws`/);
    assert.match(matrix, /n8n Gmail \/ Docs \/ Drive \/ Sheets nodes/);
});

test('local workspace docs explain CLI-first builder habits across Antigravity, Claude, Codex, and Grok', () => {
    const overview = read('docs/tool-usages/agentic-local-workspaces.md');
    const google = read('docs/tool-usages/google-local-workspace.md');
    const claude = read('docs/tool-usages/claude-code-local-workspace.md');
    const codex = read('docs/tool-usages/openai-codex-local-workspace.md');
    const grok = read('docs/tool-usages/grok-build-local-workspace.md');
    const googleClients = read('docs/mcp-setup/google-workspace-agentic-clients.md');
    const microsoftClients = read('docs/mcp-setup/microsoft-365-agentic-clients.md');
    const t3Guide = read('docs/tool-usages/t3-code-orchestrator.md');
    const duetGuide = read('docs/tool-usages/claude-duet.md');
    const remoteAgentsGuide = read('docs/tool-usages/antigravity-remote-agents.md');

    assert.match(overview, /Builders \/ Practitioners/i);
    assert.match(overview, /Accelerators/i);
    assert.match(overview, /CLI is usually the most durable source of truth/i);
    assert.match(overview, /t3-code-orchestrator\.md/);
    assert.match(overview, /claude-duet\.md/);
    assert.match(overview, /antigravity-remote-agents\.md/);
    assert.match(google, /Antigravity CLI \(`agy`\)/);
    assert.match(google, /gws-cli-machine-setup\.md/);
    assert.match(google, /mcp_config\.json/);
    assert.match(claude, /gws-cli-machine-setup\.md/);
    assert.match(claude, /claude mcp add/);
    assert.match(codex, /gws-cli-machine-setup\.md/);
    assert.match(codex, /codex mcp add/);
    assert.match(grok, /curl -fsSL https:\/\/x\.ai\/cli\/install\.sh/);
    assert.match(grok, /irm https:\/\/x\.ai\/cli\/install\.ps1/);
    assert.match(googleClients, /Antigravity CLI \(`agy`\)/);
    assert.match(googleClients, /Antigravity App/);
    assert.match(googleClients, /OpenAI Codex/);
    assert.match(googleClients, /Claude Code app/);
    assert.match(googleClients, /Claude Code CLI/);
    assert.match(googleClients, /Grok Build/);
    assert.match(microsoftClients, /Microsoft 365, also commonly called Office 365/i);
    assert.match(microsoftClients, /mcp_config\.json/);
    assert.match(microsoftClients, /codex mcp add microsoft365/);
    assert.match(microsoftClients, /claude mcp add microsoft365/);
    assert.match(microsoftClients, /grok mcp add microsoft365/);
    assert.match(t3Guide, /noemi-agent/);
    assert.match(t3Guide, /delegate_task/);
    assert.match(duetGuide, /EEA, the UK, or Switzerland/i);
    assert.match(duetGuide, /Claude Code/);
    assert.match(remoteAgentsGuide, /Hosted remote agents/i);
    assert.match(remoteAgentsGuide, /Network secrets/i);
});

test('localized operating profile docs separate culture from translation and guard against stereotypes', () => {
    const framework = read('docs/frameworks/localized-operating-profiles.md');
    const profilesReadme = read('operating-profiles/README.md');

    assert.match(framework, /without collapsing everything into simple translation/i);
    assert.match(framework, /language family/i);
    assert.match(framework, /subregion or city cluster/i);
    assert.match(framework, /inferred gender/i);
    assert.match(profilesReadme, /culturally grounded execution/i);
    assert.match(profilesReadme, /assumed identity/i);
});

test('value lens docs separate success logic from identity and define starter comparison lenses', () => {
    const framework = read('docs/frameworks/value-lenses.md');
    const lensesReadme = read('value-lenses/README.md');
    const performance = read('value-lenses/performance-efficiency.md');
    const care = read('value-lenses/care-continuity.md');
    const balanced = read('value-lenses/balanced-enterprise.md');

    assert.match(framework, /what counts as success here/i);
    assert.match(framework, /should use \*\*neutral operational names\*\*/i);
    assert.match(framework, /should never be silently inferred from gender or identity/i);
    assert.match(framework, /Demographic Math[ée]sis/i);
    assert.match(lensesReadme, /explicit success criteria and tradeoff logic/i);
    assert.match(lensesReadme, /Comparison Mode/i);
    assert.match(performance, /ROI/i);
    assert.match(performance, /Demographic Debt/i);
    assert.match(care, /Care Capital/i);
    assert.match(care, /10-year horizon/i);
    assert.match(balanced, /default/i);
    assert.match(balanced, /Demographic Footprint/i);
    assert.match(balanced, /business viability/i);
});

test('visual guides provide distinct views for structure, navigation, execution, and workshop exploration', () => {
    const visualsIndex = read('docs/visuals/README.md');
    const systemMap = read('docs/visuals/noemi-system-map.md');
    const audienceMap = read('docs/visuals/noemi-audience-entry-map.md');
    const runtimeFlow = read('docs/visuals/noemi-runtime-flow.md');
    const mindMap = read('docs/visuals/noemi-workshop-mind-map.md');

    assert.match(visualsIndex, /system map/i);
    assert.match(visualsIndex, /audience entry map/i);
    assert.match(visualsIndex, /runtime flow/i);
    assert.match(visualsIndex, /mind map/i);
    assert.match(systemMap, /Phase 0 Security/i);
    assert.match(systemMap, /Value Lenses/i);
    assert.match(audienceMap, /Client \/ Buyer/i);
    assert.match(audienceMap, /Builder \/ Accelerator/i);
    assert.match(runtimeFlow, /Guardian and Governance/i);
    assert.match(runtimeFlow, /Audit and ROI/i);
    assert.match(mindMap, /mindmap/);
    assert.match(mindMap, /Virtual Workforce/i);
});

test('n8n guidance avoids invented helper APIs and documents the real runtime surface', () => {
    const persona = read('docs/tool-usages/n8n-expert-persona.md');
    const protocol = read('mcp-protocols/n8n.md');

    assert.doesNotMatch(persona, /tools_documentation\(\)|validate_node\(|validate_workflow/);
    assert.match(persona, /n8n editor or API/i);
    assert.match(protocol, /Do Not Assume Hidden Helper Tools/);
});

test('.env.template inventories all NOEMI_DOCKER_SMOKE_* variables consumed by the e2e suite', () => {
    // REQUIREMENTS.md §9 mandates that the test suite cover Docker env
    // inventories including NOEMI_DOCKER_SMOKE_* variables. Resolves
    // CLARIFICATIONS Q [2026-05-29] / Q [2026-06-11] (Decision [2026-06-19-0003]).
    const envTemplate = read('.env.template');
    const smokeTest = read('tests/e2e/docker-smoke.test.js');

    // 1. Discover every NOEMI_DOCKER_SMOKE_* variable referenced by the e2e suite.
    const referenced = new Set();
    const refPattern = /NOEMI_DOCKER_SMOKE_[A-Z0-9_]+/g;
    let match;
    while ((match = refPattern.exec(smokeTest)) !== null) {
        referenced.add(match[0]);
    }
    assert.ok(
        referenced.size > 0,
        'docker-smoke.test.js should reference at least one NOEMI_DOCKER_SMOKE_* variable'
    );

    // 2. Every referenced variable must appear in .env.template as a KEY=VALUE
    //    declaration (i.e. inventoried, not just commented).
    for (const name of referenced) {
        const declPattern = new RegExp(`^${name}=`, 'm');
        assert.match(
            envTemplate,
            declPattern,
            `${name} is consumed by tests/e2e/docker-smoke.test.js but missing from .env.template`
        );
    }

    // 3. Each declared NOEMI_DOCKER_SMOKE_* variable must have a non-empty
    //    default value so the test suite has a usable baseline without a vault.
    const declPattern = /^(NOEMI_DOCKER_SMOKE_[A-Z0-9_]+)=(.*)$/gm;
    let decl;
    while ((decl = declPattern.exec(envTemplate)) !== null) {
        assert.ok(
            decl[2].trim().length > 0,
            `${decl[1]} in .env.template must have a non-empty default value`
        );
    }
});

test('RFP responder workflow uses the current Google Gemini node path', () => {
    const workflow = JSON.parse(read('examples/workflows/rfp-responder.json'));
    const workflowText = read('examples/workflows/rfp-responder.json');
    const geminiNode = workflow.nodes.find((node) => node.name === 'Analyze Request (Gemini)');

    assert.ok(geminiNode, 'Expected Analyze Request (Gemini) node to exist');
    assert.equal(geminiNode.type, '@n8n/n8n-nodes-langchain.googleGemini');
    assert.match(workflowText, /models\/gemini-flash-latest/);
    assert.match(workflowText, /REPLACE_WITH_YOUR_GEMINI_API_CREDENTIAL_ID/);
    assert.doesNotMatch(workflowText, /@n8n\/n8n-nodes-langchain\.chainLlm/);
});

test('Gemini reference workflows use the stable flash alias, not a dated SKU', () => {
    const files = [
        'examples/workflows/rfp-responder.json',
        'n8n-templates/layer-b-labs/customer-inquiry-router.json',
        'docs/n8n-workflows/ai-email-triage.json',
        'docs/n8n-workflows/lab-2-1-json-structuring-validation.json',
        'docs/n8n-workflows/lab-2-2-iterative-workflow-automation.json',
        'docs/n8n-workflows/scaled-contact-inquiry-pipeline.json',
    ];
    for (const file of files) {
        const text = read(file);
        assert.match(text, /models\/gemini-flash-latest/, `${file} must use the stable alias`);
        assert.doesNotMatch(text, /gemini-3\.[678]-flash/, `${file} still pins a dated Flash SKU`);
        assert.doesNotMatch(text, /gemini-2\.5-flash/, `${file} still pins retired 2.5 Flash`);
    }
});

test('Grok companion n8n workflows use the official xAI chat-model path', () => {
    const rfp = JSON.parse(read('examples/workflows/rfp-responder-grok.json'));
    const rfpText = read('examples/workflows/rfp-responder-grok.json');
    const lab = JSON.parse(read('n8n-templates/layer-b-labs/customer-inquiry-router-grok.json'));
    const labText = read('n8n-templates/layer-b-labs/customer-inquiry-router-grok.json');

    const rfpChain = rfp.nodes.find((node) => node.name === 'Analyze Request (Grok)');
    const rfpModel = rfp.nodes.find((node) => node.type === '@n8n/n8n-nodes-langchain.lmChatXAiGrok');
    const labChain = lab.nodes.find((node) => node.name === 'Triage Coworker (Grok)');
    const labModel = lab.nodes.find((node) => node.type === '@n8n/n8n-nodes-langchain.lmChatXAiGrok');

    assert.ok(rfpChain, 'Expected Analyze Request (Grok) chain node');
    assert.equal(rfpChain.type, '@n8n/n8n-nodes-langchain.chainLlm');
    assert.ok(rfpModel, 'Expected xAI Grok Chat Model on the RFP companion');
    assert.match(rfpText, /REPLACE_WITH_YOUR_XAI_API_CREDENTIAL_ID/);
    assert.equal(
        rfp.nodes.some((node) => node.type === '@n8n/n8n-nodes-langchain.googleGemini'),
        false
    );
    assert.doesNotMatch(rfpText, /candidates\[0\]\.content\.parts\[0\]\.text/);

    assert.ok(labChain, 'Expected Triage Coworker (Grok) chain node');
    assert.equal(labChain.type, '@n8n/n8n-nodes-langchain.chainLlm');
    assert.ok(labModel, 'Expected xAI Grok Chat Model on the Layer B companion');
    assert.match(labText, /REPLACE_WITH_YOUR_XAI_API_CREDENTIAL_ID/);
    assert.equal(
        lab.nodes.some((node) => node.type === '@n8n/n8n-nodes-langchain.googleGemini'),
        false
    );
    assert.match(labText, /JSON\.parse\(\$json\.text\)\.category/);
});
