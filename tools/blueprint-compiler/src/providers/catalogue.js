/**
 * The gateway's model catalogue: which models it serves and what it charges.
 *
 * One GET to {gateway}/model_group/info (LiteLLM) returns both. The compiler
 * uses it to discover the Gemini model (providers/gemini.js) and to price runs
 * (config.js loadPriceTable), so neither a model id nor its price has to be
 * written into this package and kept up to date by hand. The gateway bills
 * against the same prices, so the scoreboard and the spending cap agree with
 * what NewPush is charged.
 *
 * Same key, origin, timeout and retry policy as every other gateway call
 * (gateway.js). Results are cached per gateway and key for CACHE_TTL_MS, so a
 * busy Studio server asks at most once every ten minutes, and concurrent runs
 * (the Arena starts one per provider) share one request.
 */
import { gatewayErrorText, httpError, withGatewayRetry } from "./gateway.js";
import { modelKey } from "../config.js";

export const CACHE_TTL_MS = 10 * 60 * 1000;

/** @type {Map<string, { at: number, pending: Promise<Catalogue> }>} */
const cache = new Map();

/** For tests: forget every cached catalogue. */
export function clearCatalogueCache() {
  cache.clear();
}

/**
 * @typedef {{ models: string[], prices: Map<string, { inputPerMTok: number, outputPerMTok: number }> }} Catalogue
 */

const perMillion = (v) => (Number.isFinite(v) && v >= 0 ? Math.round(v * 1e6 * 1e6) / 1e6 : null);

/**
 * Turn a /model_group/info body into model ids and a price Map keyed like the
 * price table (modelKey: any `vendor/` prefix dropped). A group with no price
 * is listed but not priced. When two groups share a key, the first priced one
 * wins; the gateway lists `google/x` priced and a bare `x` alias unpriced.
 *
 * @returns {Catalogue}
 */
export function parseCatalogue(body) {
  const rows = Array.isArray(body?.data) ? body.data : null;
  if (!rows) {
    throw httpError("NewPush AI gateway (catalogue) returned an unexpected body.", 502);
  }

  const models = [];
  const prices = new Map();
  for (const row of rows) {
    const group = typeof row?.model_group === "string" ? row.model_group.trim() : "";
    if (!group) continue;
    models.push(group);

    const inputPerMTok = perMillion(row.input_cost_per_token);
    const outputPerMTok = perMillion(row.output_cost_per_token);
    const key = modelKey(group);
    if (inputPerMTok !== null && outputPerMTok !== null && !prices.has(key)) {
      prices.set(key, { inputPerMTok, outputPerMTok });
    }
  }
  return { models, prices };
}

/**
 * The catalogue for this gateway, from cache when fresh.
 *
 * @param {ReturnType<import("./gateway.js").loadGatewayConfig>} config
 * @param {{ now?: () => number }} [opts]
 * @returns {Promise<Catalogue>}
 */
export function loadCatalogue(config, { now = Date.now } = {}) {
  // Keys can see different models, so a catalogue is never shared across keys.
  const slot = `${config.gateway}\n${config.apiKey}`;
  const hit = cache.get(slot);
  if (hit && now() - hit.at < CACHE_TTL_MS) return hit.pending;

  const pending = withGatewayRetry(async () => {
    const response = await fetch(`${config.gateway}/model_group/info`, {
      headers: { Authorization: `Bearer ${config.apiKey}` },
      signal: AbortSignal.timeout(config.timeoutMs),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw httpError(
        `NewPush AI gateway (catalogue) returned ${response.status}: ${gatewayErrorText(text, config.apiKey)}`,
        response.status,
      );
    }
    let body;
    try {
      body = await response.json();
    } catch {
      throw httpError("NewPush AI gateway (catalogue) returned unparseable JSON.", 502);
    }
    return parseCatalogue(body);
  }, config);

  cache.set(slot, { at: now(), pending });
  // A failure is not remembered: the next run asks again.
  pending.catch(() => {
    if (cache.get(slot)?.pending === pending) cache.delete(slot);
  });
  return pending;
}
