#!/bin/bash

MODE="builder"

print_usage() {
    cat <<'EOF'
Usage: bash scripts/verify-env.sh [--mode builder|antigravity|gemini|claude|codex|grok|docker|n8n]

Modes:
  builder      Default beginner path. Requires Git, Node.js, and at least one supported local AI client.
  antigravity  Antigravity CLI (`agy`) local path (Google's successor to Gemini CLI).
  gemini       Compatibility alias for `antigravity` (checks `agy`).
  claude       Claude Code CLI local path.
  codex        OpenAI Codex CLI local path.
  grok         Grok Build CLI local path.
  docker       Docker home and runtime verification path.
  n8n          n8n automation path without assuming a local AI client or Docker.
EOF
}

while [ $# -gt 0 ]; do
    case "$1" in
        --mode)
            MODE="$2"
            shift 2
            ;;
        --mode=*)
            MODE="${1#*=}"
            shift
            ;;
        -h|--help)
            print_usage
            exit 0
            ;;
        *)
            MODE="$1"
            shift
            ;;
    esac
done

MODE="$(printf '%s' "$MODE" | tr '[:upper:]' '[:lower:]')"

case "$MODE" in
    builder|antigravity|gemini|claude|codex|grok|docker|n8n)
        ;;
    *)
        echo -e "❌ Unknown mode: $MODE"
        print_usage
        exit 1
        ;;
esac

echo -e "\n🚀 Starting Project NoéMI Pre-Flight Check ($MODE mode)...\n"

ALL_GOOD=true

check_tool() {
    if command -v "$2" >/dev/null 2>&1; then
        echo -e "✅ $1 is installed."
        return 0
    else
        echo -e "❌ $1 is missing. Please install it."
        return 1
    fi
}

note_tool() {
    if command -v "$2" >/dev/null 2>&1; then
        echo -e "✅ $1 is installed."
    else
        echo -e "ℹ️  $1 is not installed."
    fi
}

check_any_local_client() {
    local found_clients=()

    for tool in agy claude codex grok; do
        if command -v "$tool" >/dev/null 2>&1; then
            found_clients+=("$tool")
        fi
    done

    if [ "${#found_clients[@]}" -gt 0 ]; then
        echo -e "✅ Found supported local AI client(s): ${found_clients[*]}."
        return 0
    fi

    if command -v gemini >/dev/null 2>&1; then
        echo -e "⚠️  Found legacy 'gemini' binary. Google transitioned Gemini CLI to Antigravity CLI (agy)."
        echo -e "   Install agy: curl -fsSL https://antigravity.google/cli/install.sh | bash"
        return 0
    fi

    echo -e "❌ No supported local AI client found."
    echo -e "   Install at least one of: Antigravity CLI (agy), Claude Code CLI, OpenAI Codex, or Grok Build."
    return 1
}

check_tool "Git" "git" || ALL_GOOD=false
check_tool "Node.js" "node" || ALL_GOOD=false

case "$MODE" in
    builder)
        check_any_local_client || ALL_GOOD=false
        note_tool "Docker" "docker"
        ;;
    antigravity|gemini)
        if [ "$MODE" = "gemini" ]; then
            echo -e "ℹ️  'gemini' mode is a compatibility alias for 'antigravity' (Google transitioned Gemini CLI to Antigravity CLI 'agy')."
        fi
        check_tool "Antigravity CLI (agy)" "agy" || ALL_GOOD=false
        note_tool "Docker" "docker"
        ;;
    claude)
        check_tool "Claude Code CLI" "claude" || ALL_GOOD=false
        note_tool "Docker" "docker"
        ;;
    codex)
        check_tool "OpenAI Codex CLI" "codex" || ALL_GOOD=false
        note_tool "Docker" "docker"
        ;;
    grok)
        check_tool "Grok Build CLI" "grok" || ALL_GOOD=false
        note_tool "Docker" "docker"
        ;;
    docker)
        check_tool "Docker" "docker" || ALL_GOOD=false
        note_tool "Antigravity CLI (agy)" "agy"
        note_tool "Claude Code CLI" "claude"
        note_tool "OpenAI Codex CLI" "codex"
        note_tool "Grok Build CLI" "grok"
        ;;
    n8n)
        note_tool "Docker" "docker"
        note_tool "Antigravity CLI (agy)" "agy"
        note_tool "Claude Code CLI" "claude"
        note_tool "OpenAI Codex CLI" "codex"
        note_tool "Grok Build CLI" "grok"
        ;;
esac

if [ "$ALL_GOOD" = false ]; then
    echo -e "\n⚠️ Please install the missing tools for the selected path and run this script again.\n"
    exit 1
fi

NODE_MAJOR="$(node -v | sed -E 's/^v([0-9]+).*/\1/')"
if [ "${NODE_MAJOR}" -lt 24 ]; then
    echo -e "❌ Node.js $(node -v) is too old. Install Node.js 24.x LTS for this repository."
    exit 1
fi
echo -e "✅ Node.js $(node -v) meets the 24.x LTS baseline."

echo -e "\n🔒 Checking SecretOps CLI (Fetch-on-Demand)..."
SECRETS_CLI=false
SECRETS_AUTH=false
if command -v op >/dev/null 2>&1; then
    echo -e "✅ 1Password CLI (op) is installed."
    SECRETS_CLI=true
    if op user get --me >/dev/null 2>&1; then
        echo -e "   ✅ Authenticated to 1Password."
        SECRETS_AUTH=true
    else
        echo -e "   ⚠️  Not authenticated to 1Password. Run 'op signin'."
    fi
fi
if command -v infisical >/dev/null 2>&1; then
    echo -e "✅ Infisical CLI is installed."
    SECRETS_CLI=true
    if infisical whoami >/dev/null 2>&1; then
        echo -e "   ✅ Authenticated to Infisical."
        SECRETS_AUTH=true
    else
        echo -e "   ⚠️  Not authenticated to Infisical. Run 'infisical login'."
    fi
fi
if command -v gcloud >/dev/null 2>&1; then
    echo -e "✅ Google Cloud CLI (gcloud) is installed (Secret Manager)."
    SECRETS_CLI=true
    # stdout is an access token. Discard it. Do not echo it.
    if gcloud auth application-default print-access-token >/dev/null 2>&1; then
        echo -e "   ✅ Application Default Credentials are present."
        SECRETS_AUTH=true
    else
        echo -e "   ⚠️  No Application Default Credentials. Run 'gcloud auth application-default login'."
    fi
fi
if command -v az >/dev/null 2>&1; then
    echo -e "✅ Azure CLI (az) is installed (Azure Key Vault)."
    SECRETS_CLI=true
    if az account show >/dev/null 2>&1; then
        echo -e "   ✅ Authenticated to Azure."
        SECRETS_AUTH=true
    else
        echo -e "   ⚠️  Not authenticated to Azure. Run 'az login'."
    fi
fi
if [ "$SECRETS_CLI" = false ]; then
    echo -e "⚠️ No SecretOps CLI found. Install at least one before you connect business systems:"
    echo -e "   - 1Password CLI: https://developer.1password.com/docs/cli/get-started/"
    echo -e "   - Infisical CLI: https://infisical.com/docs/cli/overview"
    echo -e "   - Google Cloud CLI, for Secret Manager: https://docs.cloud.google.com/sdk/docs/install"
    echo -e "   - Azure CLI, for Key Vault: https://learn.microsoft.com/cli/azure/install-azure-cli"
    echo -e "   Local repo-only prompts can still work without secrets, but Gmail, GitHub, n8n, and Workspace flows should use Fetch-on-Demand wrappers."
fi

# CLAUDE.md mandate: missing or invalid SecretOps authentication in docker mode
# MUST be fatal (exit 1); it stays a warning in every other mode to support
# local exploration.
if [ "$MODE" = "docker" ] && [ "$SECRETS_AUTH" = false ]; then
    echo -e "❌ docker mode requires an authenticated SecretOps CLI (infisical login, op signin, gcloud ADC, or az login). Aborting."
    exit 1
fi

echo -e "\n🔑 Checking common API key env vars in the current shell..."
check_env_var() {
    if [ -n "${!1}" ]; then
        echo -e "✅ $1 is set in the current environment."
    else
        echo -e "ℹ️  $1 is not set in the current environment."
    fi
}

# GEMINI_API_KEY is deliberately NOT checked: the Google org policy disallows
# API keys outright; the review path authenticates via ADC / Workload Identity
# Federation instead (see docs/examples/cross-model-review-setup.md).
check_env_var "ANTHROPIC_API_KEY"
check_env_var "OPENAI_API_KEY"
check_env_var "XAI_API_KEY"

echo -e "\n☁️  Checking Google ADC (review path — no API key exists by policy)..."
if command -v gcloud >/dev/null 2>&1; then
    if gcloud auth application-default print-access-token >/dev/null 2>&1; then
        echo -e "✅ Application Default Credentials are live."
    else
        echo -e "ℹ️  gcloud installed but ADC not authenticated. For local review runs: gcloud auth application-default login"
    fi
else
    echo -e "ℹ️  gcloud CLI not installed — only needed for local cross-model review runs (CI uses federation)."
fi

echo -e "\n🧭 Recommended next step for $MODE mode:"
case "$MODE" in
    builder)
        echo -e "   Read docs/examples/zero-to-first-agent.md and prove one safe local task first."
        ;;
    antigravity|gemini|claude|codex|grok)
        echo -e "   Generate context with node scripts/generate_all.js and run one read-only local task first."
        ;;
    docker)
        echo -e "   Generate context, run npm run validate, then npm run test:e2e on this Docker-capable host."
        ;;
    n8n)
        echo -e "   Follow docs/examples/n8n-google-workspace-quickstart.md and keep human approval on the last mutating step."
        ;;
esac

echo -e "\n🎉 Pre-flight complete.\n"
