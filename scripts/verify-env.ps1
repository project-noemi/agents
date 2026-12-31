param(
    [ValidateSet("builder", "antigravity", "gemini", "claude", "codex", "grok", "docker", "n8n")]
    [string]$Mode = "builder"
)

Write-Host "🚀 Starting Project NoéMI Pre-Flight Check ($Mode mode)..." -ForegroundColor Cyan

function Check-Tool($Name, $Command) {
    if (Get-Command $Command -ErrorAction SilentlyContinue) {
        Write-Host "✅ $Name is installed." -ForegroundColor Green
        return $true
    }

    Write-Host "❌ $Name is missing. Please install it." -ForegroundColor Red
    return $false
}

function Note-Tool($Name, $Command) {
    if (Get-Command $Command -ErrorAction SilentlyContinue) {
        Write-Host "✅ $Name is installed." -ForegroundColor Green
    } else {
        Write-Host "ℹ️  $Name is not installed." -ForegroundColor Cyan
    }
}

function Check-AnyLocalClient {
    $clients = @()

    if (Get-Command agy -ErrorAction SilentlyContinue) { $clients += "agy" }
    if (Get-Command claude -ErrorAction SilentlyContinue) { $clients += "claude" }
    if (Get-Command codex -ErrorAction SilentlyContinue) { $clients += "codex" }
    if (Get-Command grok -ErrorAction SilentlyContinue) { $clients += "grok" }

    if ($clients.Count -gt 0) {
        Write-Host "✅ Found supported local AI client(s): $($clients -join ', ')." -ForegroundColor Green
        return $true
    }

    if (Get-Command gemini -ErrorAction SilentlyContinue) {
        Write-Host "⚠️  Found legacy 'gemini' binary. Google transitioned Gemini CLI to Antigravity CLI (agy)." -ForegroundColor Yellow
        Write-Host "   Install agy: irm https://antigravity.google/cli/install.ps1 | iex" -ForegroundColor Yellow
        return $true
    }

    Write-Host "❌ No supported local AI client found." -ForegroundColor Red
    Write-Host "   Install at least one of: Antigravity CLI (agy), Claude Code CLI, OpenAI Codex, or Grok Build." -ForegroundColor Yellow
    return $false
}

function Check-EnvVar($Name) {
    if ([Environment]::GetEnvironmentVariable($Name)) {
        Write-Host "✅ $Name is set in the current environment." -ForegroundColor Green
    } else {
        Write-Host "ℹ️  $Name is not set in the current environment." -ForegroundColor Cyan
    }
}

$allGood = $true
if (-not (Check-Tool "Git" "git")) { $allGood = $false }
if (-not (Check-Tool "Node.js" "node")) { $allGood = $false }

switch ($Mode) {
    "builder" {
        if (-not (Check-AnyLocalClient)) { $allGood = $false }
        Note-Tool "Docker" "docker"
    }
    "antigravity" {
        if (-not (Check-Tool "Antigravity CLI (agy)" "agy")) { $allGood = $false }
        Note-Tool "Docker" "docker"
    }
    "gemini" {
        Write-Host "ℹ️  'gemini' mode is a compatibility alias for 'antigravity' (Google transitioned Gemini CLI to Antigravity CLI 'agy')." -ForegroundColor Cyan
        if (-not (Check-Tool "Antigravity CLI (agy)" "agy")) { $allGood = $false }
        Note-Tool "Docker" "docker"
    }
    "claude" {
        if (-not (Check-Tool "Claude Code CLI" "claude")) { $allGood = $false }
        Note-Tool "Docker" "docker"
    }
    "codex" {
        if (-not (Check-Tool "OpenAI Codex CLI" "codex")) { $allGood = $false }
        Note-Tool "Docker" "docker"
    }
    "grok" {
        if (-not (Check-Tool "Grok Build CLI" "grok")) { $allGood = $false }
        Note-Tool "Docker" "docker"
    }
    "docker" {
        if (-not (Check-Tool "Docker" "docker")) { $allGood = $false }
        Note-Tool "Antigravity CLI (agy)" "agy"
        Note-Tool "Claude Code CLI" "claude"
        Note-Tool "OpenAI Codex CLI" "codex"
        Note-Tool "Grok Build CLI" "grok"
    }
    "n8n" {
        Note-Tool "Docker" "docker"
        Note-Tool "Antigravity CLI (agy)" "agy"
        Note-Tool "Claude Code CLI" "claude"
        Note-Tool "OpenAI Codex CLI" "codex"
        Note-Tool "Grok Build CLI" "grok"
    }
}

if (-not $allGood) {
    Write-Host "`n⚠️ Please install the missing tools for the selected path and run this script again." -ForegroundColor Yellow
    exit 1
}

$nodeMajor = [int]((node --version) -replace '^v([0-9]+).*$','$1')
if ($nodeMajor -lt 24) {
    Write-Host "❌ Node.js $(node --version) is too old. Install Node.js 24.x LTS for this repository." -ForegroundColor Red
    exit 1
}
Write-Host "✅ Node.js $(node --version) meets the 24.x LTS baseline." -ForegroundColor Green

Write-Host "`n🔒 Checking SecretOps CLI (Fetch-on-Demand)..." -ForegroundColor Cyan
$secretsCli = $false
$secretsAuth = $false
if (Get-Command op -ErrorAction SilentlyContinue) {
    Write-Host "✅ 1Password CLI (op) is installed." -ForegroundColor Green
    $secretsCli = $true
    & op user get --me >$null 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Authenticated to 1Password." -ForegroundColor Green
        $secretsAuth = $true
    } else {
        Write-Host "   ⚠️  Not authenticated to 1Password. Run 'op signin'." -ForegroundColor Yellow
    }
}
if (Get-Command infisical -ErrorAction SilentlyContinue) {
    Write-Host "✅ Infisical CLI is installed." -ForegroundColor Green
    $secretsCli = $true
    & infisical whoami >$null 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Authenticated to Infisical." -ForegroundColor Green
        $secretsAuth = $true
    } else {
        Write-Host "   ⚠️  Not authenticated to Infisical. Run 'infisical login'." -ForegroundColor Yellow
    }
}
if (Get-Command gcloud -ErrorAction SilentlyContinue) {
    Write-Host "✅ Google Cloud CLI (gcloud) is installed (Secret Manager)." -ForegroundColor Green
    $secretsCli = $true
    # stdout is an access token. Discard it.
    & gcloud auth application-default print-access-token >$null 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Application Default Credentials are present." -ForegroundColor Green
        $secretsAuth = $true
    } else {
        Write-Host "   ⚠️  No Application Default Credentials. Run 'gcloud auth application-default login'." -ForegroundColor Yellow
    }
}
if (Get-Command az -ErrorAction SilentlyContinue) {
    Write-Host "✅ Azure CLI (az) is installed (Azure Key Vault)." -ForegroundColor Green
    $secretsCli = $true
    & az account show >$null 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Authenticated to Azure." -ForegroundColor Green
        $secretsAuth = $true
    } else {
        Write-Host "   ⚠️  Not authenticated to Azure. Run 'az login'." -ForegroundColor Yellow
    }
}
if (-not $secretsCli) {
    Write-Host "⚠️ No SecretOps CLI found. Install at least one before you connect business systems:" -ForegroundColor Yellow
    Write-Host "   - 1Password CLI: https://developer.1password.com/docs/cli/get-started/" -ForegroundColor Yellow
    Write-Host "   - Infisical CLI: https://infisical.com/docs/cli/overview" -ForegroundColor Yellow
    Write-Host "   - Google Cloud CLI, for Secret Manager: https://docs.cloud.google.com/sdk/docs/install" -ForegroundColor Yellow
    Write-Host "   - Azure CLI, for Key Vault: https://learn.microsoft.com/cli/azure/install-azure-cli" -ForegroundColor Yellow
    Write-Host "   Local repo-only prompts can still work without secrets, but Gmail, GitHub, n8n, and Workspace flows should use Fetch-on-Demand wrappers." -ForegroundColor Yellow
}
if ($Mode -eq "docker" -and -not $secretsAuth) {
    Write-Host "❌ docker mode requires an authenticated SecretOps CLI (infisical login, op signin, gcloud ADC, or az login). Aborting." -ForegroundColor Red
    exit 1
}

Write-Host "`n🔑 Checking common API key env vars in the current shell..." -ForegroundColor Cyan
# GEMINI_API_KEY deliberately not checked: Google org policy disallows API keys;
# the review path uses ADC / Workload Identity Federation instead.
Check-EnvVar "ANTHROPIC_API_KEY"
Check-EnvVar "OPENAI_API_KEY"
Check-EnvVar "XAI_API_KEY"

Write-Host "`n🧭 Recommended next step for $Mode mode:" -ForegroundColor Cyan
switch ($Mode) {
    "builder" {
        Write-Host "   Read docs/examples/zero-to-first-agent.md and prove one safe local task first." -ForegroundColor White
    }
    "antigravity" {
        Write-Host "   Generate context with node scripts/generate_all.js and run one read-only local task first." -ForegroundColor White
    }
    "gemini" {
        Write-Host "   Generate context with node scripts/generate_all.js and run one read-only local task first." -ForegroundColor White
    }
    "claude" {
        Write-Host "   Generate context with node scripts/generate_all.js and run one read-only local task first." -ForegroundColor White
    }
    "codex" {
        Write-Host "   Generate context with node scripts/generate_all.js and run one read-only local task first." -ForegroundColor White
    }
    "grok" {
        Write-Host "   Generate context with node scripts/generate_all.js and run one read-only local task first." -ForegroundColor White
    }
    "docker" {
        Write-Host "   Generate context, run npm run validate, then npm run test:e2e on this Docker-capable host." -ForegroundColor White
    }
    "n8n" {
        Write-Host "   Follow docs/examples/n8n-google-workspace-quickstart.md and keep human approval on the last mutating step." -ForegroundColor White
    }
}

Write-Host "`n🎉 Pre-flight complete." -ForegroundColor Green
