
import { parseBlueprint } from "./parse.js";
import { validateBlueprint } from "./validate.js";
import { resolveBlueprint } from "./resolve.js";
import {
  loadLoaderConfig,
  loadModelPolicy,
  loadPriceSource,
  loadPriceTable,
  loadResolverConfig,
  modelKey,
  loadRuntime,
  RUNTIMES,
} from "./config.js";
import { loadFile } from "./loaders/file.js";
import { loadError, loadHttp } from "./loaders/http.js";
import { loadRegistry } from "./loaders/registry.js";
import { runMock } from "./providers/mock.js";
import {
  runGemini,
  resolveModelId as geminiModelId,
  TIMEOUT_VAR as GEMINI_TIMEOUT_VAR,
} from "./providers/gemini.js";
import {
  runXai,
  resolveModelId as xaiModelId,
  TIMEOUT_VAR as XAI_TIMEOUT_VAR,
} from "./providers/xai.js";
import { runMastra } from "./runtime/mastra.js";
import { loadGatewayConfig } from "./providers/gateway.js";
import { loadCatalogue } from "./providers/catalogue.js";
import { costUsd } from "./pricing.js";
import {
  isFallbackError,
  providerOrder,
  runWithFallbacks,
} from "./providers/fallback.js";

// Provider = which model answers.
// Runtime = how the model is called.
const DIRECT = { mock: runMock, gemini: runGemini, xai: runXai };
// resolveModelId is async: Gemini's model is discovered from the gateway.
const LIVE = {
  gemini: { timeoutVar: GEMINI_TIMEOUT_VAR, resolveModelId: geminiModelId },
  xai: { timeoutVar: XAI_TIMEOUT_VAR, resolveModelId: xaiModelId },
};

const isProviderError = (e) =>
  (typeof e?.code === "string" && e.code.startsWith("PROVIDER")) ||
  Number.isInteger(e?.status) ||
  isFallbackError(e);

function toCompileError(err) {
  return {
    code:
      typeof err.code === "string"
        ? err.code
        : Number.isInteger(err.status)
          ? "PROVIDER_HTTP"
          : "PROVIDER_UNAVAILABLE",
    message: err.message,
    ...(Number.isInteger(err.status) ? { status: err.status } : {}),
  };
}

const describeFailure = (e) =>
  Number.isInteger(e.status) ? `HTTP ${e.status}` : e.name;

// A run that fails after streaming was still billed for what it produced, but
// providers report no usage on failure. Estimate it at about 4 characters per
// token and count the whole persona as input: for a spending cap, an
// over-estimate is the safe side.
const CHARS_PER_TOKEN = 4;

function estimateFailedUsage({ model, markdown, prompt, streamedChars }, prices) {
  const inputTokens = Math.ceil((String(markdown).length + String(prompt).length) / CHARS_PER_TOKEN);
  const outputTokens = Math.ceil(streamedChars / CHARS_PER_TOKEN);
  const cost = model ? costUsd({ model, inputTokens, outputTokens }, prices) : null;
  return { estimated: true, inputTokens, outputTokens, ...(cost === null ? {} : { costUsd: cost }) };
}

export const PROVIDERS = Object.keys(DIRECT);

/**
 * Parse, validate and resolve persona Markdown without running a provider.
 */
export async function checkSource(markdown, source, opts = {}) {
  const ir = parseBlueprint(markdown, {
    source,
    modelPolicy: loadModelPolicy(),
  });

  const errors = validateBlueprint(ir);
  if (errors.length) {
    return { ok: false, stage: "validate", errors };
  }

  const repoRoot = opts.repoRoot || loadResolverConfig().repoRoot;
  const { resolved, errors: refErrors } = await resolveBlueprint(ir, {
    repoRoot,
  });

  if (refErrors.length) {
    return { ok: false, stage: "resolve", errors: refErrors };
  }

  return { ok: true, ir, resolved };
}

/**
 * Compile persona Markdown from any source.
 *
 * onStart fires after validation/resolution and before the provider chain.
 * onToken receives each text chunk as it arrives.
 * opts.fallbacks, when given, replaces the configured fallback chain. The
 * Arena passes [] so a failed provider is recorded, never replaced.
 * The answer's usage.costUsd is worked out from the price table (config.js).
 * opts.requirePrice refuses to start when a live provider's model has no price,
 * so a spending cap is never counting free runs by mistake.
 */
export async function compileSource(markdown, source, opts = {}) {
  const checked = await checkSource(markdown, source, opts);
  if (!checked.ok) return checked;

  const { ir, resolved } = checked;
  const preferred = opts.provider ?? ir.modelPolicy.preferred ?? "mock";
  const fallbacks = opts.fallbacks ?? ir.modelPolicy.fallbacks ?? [];

  const runtime = opts.runtime || loadRuntime();
  if (!RUNTIMES.includes(runtime)) {
    const shown =
      runtime.length > 40 ? `${runtime.slice(0, 37)}...` : runtime;

    return {
      ok: false,
      stage: "provider",
      errors: [
        {
          code: "RUNTIME",
          message: `Unknown runtime "${shown}". Known: ${RUNTIMES.join(", ")}.`,
          path: "runtime",
        },
      ],
    };
  }

  // Checked here so a bad setting fails before anything runs. The table is
  // rebuilt with the gateway's prices once the provider chain is known.
  let prices;
  let priceSource;
  try {
    prices = loadPriceTable();
    priceSource = loadPriceSource();
  } catch (err) {
    return {
      ok: false,
      stage: "provider",
      errors: [{ code: err.code, message: err.message, path: "prices" }],
    };
  }

  // This flag covers the entire provider chain. Once true, no later provider
  // may run, because its output would be appended to a partial answer.
  let emittedOutput = false;
  // What was streamed and by whom, so a run that fails mid-answer can be priced.
  let streamedChars = 0;
  let answering = null;
  let answeringModel = null;

  // Each live provider's model, resolved at most once per run. A failure to
  // resolve is that provider's failure, so it goes through fallback like any other.
  const models = new Map();
  const modelFor = (name) => {
    if (!models.has(name)) models.set(name, LIVE[name].resolveModelId());
    return models.get(name);
  };

  const emitToken = (text) => {
    if (typeof text !== "string" || text.length === 0) return;
    emittedOutput = true;
    streamedChars += text.length;
    opts.onToken?.(text);
  };

  const providers = Object.fromEntries(
    Object.entries(DIRECT).map(([name, run]) => [
      name,
      async (input) => {
        answering = name;
        answeringModel = null;
        try {
          const model = LIVE[name] ? await modelFor(name) : undefined;
          answeringModel = model ?? null;

          if (runtime === "mastra" && LIVE[name]) {
            return await runMastra(ir, input, {
              provider: name,
              timeoutVar: LIVE[name].timeoutVar,
              modelId: () => model,
              ...(typeof opts.onToken === "function" ? { onToken: emitToken } : {}),
            });
          }

          return await run(ir, input, { onToken: emitToken, model });
        } catch (err) {
          // Also guard against providers that fail to mark their own stream
          // errors. The compiler is the final authority on fallback safety.
          if (
            emittedOutput &&
            err &&
            (typeof err === "object" || typeof err === "function")
          ) {
            err.noFallback = true;
          }
          throw err;
        }
      },
    ])
  );

  // Validate the whole provider chain and its configuration before starting.
  const preflight = async () => {
    const live = providerOrder({ preferred, fallbacks, providers }).filter((name) => LIVE[name]);
    for (const name of live) loadGatewayConfig({ timeoutVar: LIVE[name].timeoutVar });
    if (!live.length) return;

    // Price with what the gateway charges now. If its prices can't be read, the
    // built-in table stands in; usually the gateway is down and the run fails anyway.
    // One try only: the run's own calls already retry, and waiting twice helps no one.
    if (priceSource === "gateway") {
      try {
        const config = loadGatewayConfig({ timeoutVar: LIVE[live[0]].timeoutVar });
        const catalogue = await loadCatalogue({ ...config, maxRetries: 0 });
        prices = loadPriceTable(process.env, catalogue.prices);
      } catch (err) {
        if (!isProviderError(err)) throw err;
      }
    }

    if (!opts.requirePrice) return;
    for (const name of live) {
      let model;
      try {
        model = await modelFor(name);
      } catch (err) {
        // The model can't be looked up now (the gateway is down, say). That
        // provider's own call gets the same failure and falls back from there,
        // so the rest of the chain still runs. Anything else, such as a retired
        // GEMINI_MODEL pin, still stops the run here.
        if (isFallbackError(err)) continue;
        throw err;
      }
      if (!prices.has(modelKey(model))) {
        const err = new Error(
          `No price for model "${modelKey(model).slice(0, 60)}". Add it to NOEMI_PRICE_TABLE before using a spending cap.`,
        );
        err.code = "PROVIDER_CONFIG";
        throw err;
      }
    }
  };

  try {
    await preflight();
  } catch (err) {
    if (!isProviderError(err)) throw err;

    return {
      ok: false,
      stage: "provider",
      errors: [{ ...toCompileError(err), path: "provider" }],
    };
  }

  const fallbacksUsed = [];
  opts.onStart?.({ provider: preferred, runtime });
  const prompt = opts.prompt ?? "Hello from the Blueprint Compiler.";

  try {
    const run = await runWithFallbacks({
      preferred,
      fallbacks,
      providers,
      input: prompt,
      onFallback: ({ provider, error }) =>
        fallbacksUsed.push({
          provider,
          reason: describeFailure(error),
        }),
    });

    // Whoever answered is who is priced; providers themselves report 0.
    const cost = costUsd({ model: run.model, ...run.usage }, prices);

    return {
      ok: true,
      ir,
      resolved,
      run: {
        ...run,
        runtime: run.runtime ?? "direct",
        usage: { ...run.usage, ...(cost === null ? {} : { costUsd: cost }) },
        fallbacks: fallbacksUsed,
      },
    };
  } catch (err) {
    if (!isProviderError(err)) throw err;

    const usage = emittedOutput && answering
      ? estimateFailedUsage({ model: answeringModel ?? undefined, markdown, prompt, streamedChars }, prices)
      : null;

    return {
      ok: false,
      stage: "provider",
      errors: [toCompileError(err)],
      fallbacks: fallbacksUsed,
      ...(usage ? { usage } : {}),
    };
  }
}

const LOAD_CODES = new Set(["LOAD", "LOAD_CONFIG"]);

async function loadThenCompile(load, label, opts) {
  let loaded;

  try {
    loaded = await load();
  } catch (err) {
    if (!LOAD_CODES.has(err.code)) throw err;

    return {
      ok: false,
      stage: "load",
      errors: [{ code: err.code, message: err.message, path: label }],
    };
  }

  const next = opts.checkOnly ? checkSource : compileSource;
  return next(loaded.markdown, loaded.source, opts);
}

const loaderConfig = (opts) => ({
  ...loadLoaderConfig(),
  ...opts.loader,
});

const TEXT_REF = "<string>";

export function compileText(markdown, opts = {}) {
  return loadThenCompile(() => {
    const { maxBytes } = loaderConfig(opts);

    if (Buffer.byteLength(markdown, "utf8") > maxBytes) {
      throw loadError(`Persona is larger than the ${maxBytes}-byte limit.`);
    }

    return { markdown, source: { kind: "file", ref: TEXT_REF } };
  }, TEXT_REF, opts);
}

export function compileFile(filePath, opts = {}) {
  return loadThenCompile(() => loadFile(filePath), filePath, opts);
}

export function compileUrl(url, opts = {}) {
  return loadThenCompile(() => loadHttp(url, loaderConfig(opts)), url, opts);
}

export function compileRegistry(ref, opts = {}) {
  return loadThenCompile(
    () => loadRegistry(ref, loaderConfig(opts)),
    ref,
    opts
  );
}