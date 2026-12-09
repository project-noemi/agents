/**
 * Sprint 2 provider. Calls Gemini through NewPush's generative AI gateway
 * (Google-native surface: generateContent). Key, origin, timeout and retry
 * come from gateway.js; the virtual key never goes to
 * generativelanguage.googleapis.com.
 *
 * Mirrors mock.js's signature and return shape so compile.js can treat
 * every provider interchangeably.
 *
 * @param {import("../ir.js").BlueprintIR} ir
 * @param {string} prompt
 */
import { configError, emptyError, loadGatewayConfig, postSse } from "./gateway.js";
import { loadCatalogue } from "./catalogue.js";
import { buildSystemPrompt } from "./prompt.js";
// The fleet's Gemini model policy (root AGENTS.md): pick the highest stable
// Flash that is still served, and refuse retired ids. Shared, not copied, so a
// retirement added there applies here too.
import geminiResolver from "../../../../scripts/resolve-gemini-model.js";

const { isRetiredGemini, resolveFlash } = geminiResolver;

export const TIMEOUT_VAR = "GEMINI_TIMEOUT_MS";

// Google-native ids carry no `google/` prefix (that form is for the gateway's
// OpenAI surface only).
const bare = (id) => String(id).trim().replace(/^google\//, "");

// Variants share a generation with their base model (gemini-3.8-flash-cyber
// beside gemini-3.8-flash) and resolveFlash keeps catalogue order on a tie, so
// list shorter ids first: the base model wins the tie whatever order the gateway uses.
const baseFirst = (a, b) => a.length - b.length || a.localeCompare(b);

/**
 * The Google-native Gemini model id for this run.
 *
 * GEMINI_MODEL pins one (a retired id is refused). Unset, empty or `auto`
 * discovers it: the highest stable Flash in the gateway's catalogue, chosen by
 * scripts/resolve-gemini-model.js. Discovery needs the gateway, so a network
 * failure here is an ordinary provider failure and can fall back.
 */
export async function resolveGeminiModel(env = process.env) {
  const pinned = env.GEMINI_MODEL?.trim();
  if (pinned && pinned !== "auto") {
    const model = bare(pinned);
    if (isRetiredGemini(model)) {
      throw configError(
        `GEMINI_MODEL "${model.slice(0, 60)}" is retired or scheduled to retire. Unset it to use the newest Flash the gateway serves.`,
      );
    }
    return model;
  }

  const config = loadGatewayConfig({ timeoutVar: TIMEOUT_VAR }, env);
  const { models } = await loadCatalogue(config);
  const candidates = models
    .filter((id) => id.startsWith("google/"))
    .map(bare)
    .sort(baseFirst);
  const pick = resolveFlash(candidates);
  if (pick.fallback) {
    throw configError(
      "The gateway lists no servable Gemini Flash model. Set GEMINI_MODEL to pin one.",
    );
  }
  return bare(pick.model);
}

/**
 * The model as the gateway's OpenAI surface names it (`google/model`). The
 * Mastra runtime uses that surface, so one GEMINI_MODEL setting drives both runtimes.
 */
export const resolveModelId = async (env = process.env) => `google/${await resolveGeminiModel(env)}`;

// STOP and MAX_TOKENS are normal ends; everything else (SAFETY, RECITATION,
// BLOCKLIST, PROHIBITED_CONTENT, SPII, OTHER, ...) means the text can't be trusted.
const OK_FINISH = new Set([undefined, "STOP", "MAX_TOKENS", "FINISH_REASON_UNSPECIFIED"]);


/**
 * opts.model is the model compile.js already resolved for this run (either id
 * form). Without it, runGemini resolves one itself.
 */
export async function runGemini(ir, prompt, { onToken, model: resolved } = {}) {
  const config = loadGatewayConfig({ timeoutVar: TIMEOUT_VAR });
  const model = resolved ? bare(resolved) : await resolveGeminiModel();
  const started = Date.now();

  let output = "";
  let usage = {};
  let finishReason;

  await postSse(
    `${config.gateway}/google/v1beta/models/${model}:streamGenerateContent?alt=sse`,
    {
      systemInstruction: { parts: [{ text: buildSystemPrompt(ir) }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    },
    config,
    "gemini",
    (event, markEmitted) => {
      const blockReason = event.promptFeedback?.blockReason;
      if (blockReason) {
        const error = emptyError(`Gemini blocked the prompt (${blockReason}).`);
        error.noFallback = output.length > 0;
        throw error;
      }

      const candidate = event.candidates?.[0];
      if (candidate?.finishReason) finishReason = candidate.finishReason;

      if (finishReason && !OK_FINISH.has(finishReason)) {
        const error = emptyError(`Gemini stopped with finishReason ${finishReason}.`);
        error.noFallback = output.length > 0;
        throw error;
      }

      const text =
        candidate?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";

      if (text) {
        markEmitted();
        output += text;
        onToken?.(text);
      }

      if (event.usageMetadata) usage = event.usageMetadata;
    }
  );

  if (!output.trim()) {
    throw emptyError("Gemini returned an empty response.");
  }

  return {
    provider: "gemini",
    model,
    output,
    usage: {
      inputTokens: usage.promptTokenCount ?? 0,
      outputTokens: usage.candidatesTokenCount ?? 0,
      latencyMs: Date.now() - started,
      costUsd: 0,
    },
  };
}