// The gateway catalogue (providers/catalogue.js): Gemini model discovery and
// gateway prices, from the provider up to a priced compile.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { CACHE_TTL_MS, clearCatalogueCache, loadCatalogue, parseCatalogue } from "../src/providers/catalogue.js";
import { resolveGeminiModel, runGemini } from "../src/providers/gemini.js";
import { isFallbackError } from "../src/providers/fallback.js";
import { compileText } from "../src/compile.js";
import { loadPriceSource, loadServerConfig } from "../src/config.js";
import {
  errorResponse, geminiBody, jsonResponse, recordFetch, sseResponse, withEnv, withFetch,
} from "./helpers/fake-network.js";

const fixtures = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures");
const architect = readFileSync(join(fixtures, "architect.core.md"), "utf8");
const ir = { id: "coding/architect", title: "Architect", sections: { Role: "Keep structure sound." }, skills: [] };
const config = { apiKey: "test-key", gateway: "https://gw.example.test", timeoutMs: 1000, maxRetries: 0, retryBaseMs: 0 };

// What /model_group/info looks like: vendor-prefixed groups carry per-token
// prices; bare aliases are listed unpriced.
const row = (model_group, input, output) => ({
  model_group, input_cost_per_token: input ?? null, output_cost_per_token: output ?? null,
});
const CATALOGUE = {
  data: [
    row("gemini-3.8-flash"),
    row("google/gemini-3.8-flash-cyber", 1.5e-6, 7.5e-6),
    row("google/gemini-3.8-flash", 7.5e-7, 3.75e-6),
    row("google/gemini-3.7-flash", 5e-7, 3e-6), // retired: never picked
    row("google/gemini-3.5-flash", 1.5e-6, 9e-6),
    row("google/gemini-3.5-flash-lite", 3e-7, 2.5e-6),
    row("google/gemini-flash-latest", 7.5e-7, 3.75e-6), // an alias: never picked
    row("google/gemini-3.1-pro-preview", 2e-6, 1.2e-5),
    row("xai/grok-4.6", 2e-6, 6e-6),
  ],
};

const isCatalogue = (url) => String(url).endsWith("/model_group/info");
const discover = { AI_GW_API_KEY: "test-key", AI_GW_BASE_URL: "https://gw.example.test", AI_GW_MAX_RETRIES: "0", GEMINI_MODEL: undefined };

test.beforeEach(() => clearCatalogueCache());

// ---- parsing and fetching -------------------------------------------------

test("catalogue: lists every group and prices per million tokens, keyed without the vendor", () => {
  const { models, prices } = parseCatalogue(CATALOGUE);
  assert.equal(models.length, CATALOGUE.data.length);
  assert.deepEqual(prices.get("gemini-3.8-flash"), { inputPerMTok: 0.75, outputPerMTok: 3.75 });
  assert.deepEqual(prices.get("grok-4.6"), { inputPerMTok: 2, outputPerMTok: 6 });
});

test("catalogue: an unexpected body is a fallback-worthy gateway failure", () => {
  assert.throws(() => parseCatalogue({ models: [] }), (e) => e.status === 502 && isFallbackError(e));
});

test("catalogue: one authenticated GET, key never in the URL, cached for the TTL", async () => {
  const fake = recordFetch(async () => jsonResponse(CATALOGUE));
  await withFetch(fake, async () => {
    let now = 0;
    await loadCatalogue(config, { now: () => now });
    now = CACHE_TTL_MS - 1;
    await loadCatalogue(config, { now: () => now });
    assert.equal(fake.calls.length, 1, "second read comes from the cache");
    now = CACHE_TTL_MS + 1;
    await loadCatalogue(config, { now: () => now });
    assert.equal(fake.calls.length, 2, "a stale cache is refreshed");
  });
  assert.equal(fake.calls[0].url, "https://gw.example.test/model_group/info");
  assert.equal(fake.calls[0].init.headers.Authorization, "Bearer test-key");
  assert.ok(!fake.calls[0].url.includes("test-key"));
});

test("catalogue: an HTTP failure carries its status", async () => {
  await withFetch(async () => errorResponse(503), () =>
    assert.rejects(() => loadCatalogue(config), (e) => e.status === 503 && isFallbackError(e)));
});

test("catalogue: a refusal that echoes the key never carries it in the error", async () => {
  const key = "sk-live-0123456789abcdef";
  clearCatalogueCache();
  await withFetch(async () => errorResponse(401, `Invalid proxy server token passed. Received API Key = ${key}`), () =>
    assert.rejects(() => loadCatalogue({ ...config, apiKey: key }),
      (e) => e.status === 401 && !e.message.includes(key) && e.message.includes("[redacted]")));
});

// ---- Gemini model discovery -------------------------------------------------

test("gemini: unset GEMINI_MODEL picks the newest stable Flash the gateway serves", async () => {
  const fake = recordFetch(async (url) => isCatalogue(url) ? jsonResponse(CATALOGUE) : sseResponse([geminiBody("ok")]));
  await withEnv(discover, () => withFetch(fake, async () => {
    // Not 3.7 (retired), not -latest (an alias), not -lite or Pro, and the base
    // model beats its -cyber variant although the catalogue lists the variant first.
    assert.equal(await resolveGeminiModel(), "gemini-3.8-flash");
    const result = await runGemini(ir, "hello");
    assert.equal(result.model, "gemini-3.8-flash");
  }));
  assert.match(fake.calls.at(-1).url, /\/google\/v1beta\/models\/gemini-3\.8-flash:streamGenerateContent/);
});

test("gemini: GEMINI_MODEL=auto discovers too", async () => {
  await withEnv({ ...discover, GEMINI_MODEL: "auto" }, () =>
    withFetch(async () => jsonResponse(CATALOGUE), async () => {
      assert.equal(await resolveGeminiModel(), "gemini-3.8-flash");
    }));
});

test("gemini: a pinned model is used as given and needs no catalogue", async () => {
  await withEnv({ ...discover, GEMINI_MODEL: "google/gemini-3.1-pro-preview" }, () =>
    withFetch(() => { throw new Error("no fetch expected"); }, async () => {
      assert.equal(await resolveGeminiModel(), "gemini-3.1-pro-preview");
    }));
});

test("gemini: a pinned retired model fails closed and is not fallback-worthy", async () => {
  await withEnv({ ...discover, GEMINI_MODEL: "gemini-3.7-flash" }, () =>
    withFetch(() => { throw new Error("no fetch expected"); }, () =>
      assert.rejects(() => resolveGeminiModel(), (e) =>
        e.code === "PROVIDER_CONFIG" && /retire/.test(e.message) && !isFallbackError(e))));
});

test("gemini: a catalogue with no servable Flash asks for a pin", async () => {
  const noFlash = { data: [row("google/gemini-3.1-pro-preview", 1e-6, 1e-6), row("google/gemini-flash-latest", 1e-6, 1e-6)] };
  await withEnv(discover, () => withFetch(async () => jsonResponse(noFlash), () =>
    assert.rejects(() => resolveGeminiModel(), (e) => e.code === "PROVIDER_CONFIG" && /GEMINI_MODEL/.test(e.message))));
});

test("gemini: an unreachable catalogue falls back to the next provider", async () => {
  await withEnv({ ...discover, NOEMI_PRICE_SOURCE: "table" }, () =>
    withFetch(async () => errorResponse(503), async () => {
      const result = await compileText(architect, { provider: "gemini", fallbacks: ["mock"] });
      assert.equal(result.ok, true);
      assert.equal(result.run.provider, "mock");
      assert.deepEqual(result.run.fallbacks, [{ provider: "gemini", reason: "HTTP 503" }]);
    }));
});

test("gemini: under a spending cap, an unreachable catalogue still falls back", async () => {
  await withEnv({ ...discover, NOEMI_PRICE_SOURCE: "table" }, () =>
    withFetch(async () => errorResponse(503), async () => {
      const result = await compileText(architect, { provider: "gemini", fallbacks: ["mock"], requirePrice: true });
      assert.equal(result.ok, true);
      assert.equal(result.run.provider, "mock");
      assert.deepEqual(result.run.fallbacks, [{ provider: "gemini", reason: "HTTP 503" }]);
    }));
});

test("gemini: under a spending cap, a retired pin still stops the run before it starts", async () => {
  await withEnv({ ...discover, GEMINI_MODEL: "gemini-3.7-flash", NOEMI_PRICE_SOURCE: "table" }, () =>
    withFetch(() => { throw new Error("no fetch expected"); }, async () => {
      const result = await compileText(architect, { provider: "gemini", fallbacks: ["mock"], requirePrice: true });
      assert.equal(result.ok, false);
      assert.equal(result.errors[0].code, "PROVIDER_CONFIG");
    }));
});

// ---- gateway prices ---------------------------------------------------------

const priced = (catalogue) => recordFetch(async (url) => isCatalogue(url)
  ? jsonResponse(catalogue)
  : sseResponse([geminiBody("ok", { promptTokenCount: 1_000_000, candidatesTokenCount: 1_000_000 })]));

test("prices: a live run is priced at what the gateway charges now", async () => {
  // The gateway has moved on from the built-in $0.75 / $3.75.
  const raised = { data: [row("google/gemini-3.8-flash", 1.5e-6, 7.5e-6)] };
  await withEnv({ ...discover, NOEMI_PRICE_SOURCE: undefined, NOEMI_PRICE_TABLE: undefined }, () =>
    withFetch(priced(raised), async () => {
      const result = await compileText(architect, { provider: "gemini" });
      assert.equal(result.ok, true);
      assert.equal(result.run.usage.costUsd, 9, "1M in * $1.50 + 1M out * $7.50");
    }));
});

test("prices: NOEMI_PRICE_TABLE still overrides the gateway", async () => {
  await withEnv({
    ...discover, NOEMI_PRICE_SOURCE: undefined,
    NOEMI_PRICE_TABLE: '{"gemini-3.8-flash":{"inputPerMTok":1,"outputPerMTok":1}}',
  }, () => withFetch(priced(CATALOGUE), async () => {
    assert.equal((await compileText(architect, { provider: "gemini" })).run.usage.costUsd, 2);
  }));
});

test("prices: unreadable gateway prices fall back to the built-in table", async () => {
  const fake = recordFetch(async (url) => isCatalogue(url)
    ? errorResponse(404)
    : sseResponse([geminiBody("ok", { promptTokenCount: 1_000_000, candidatesTokenCount: 1_000_000 })]));
  await withEnv({ ...discover, GEMINI_MODEL: "gemini-3.8-flash", NOEMI_PRICE_SOURCE: undefined, NOEMI_PRICE_TABLE: undefined }, () =>
    withFetch(fake, async () => {
      assert.equal((await compileText(architect, { provider: "gemini" })).run.usage.costUsd, 4.5);
    }));
});

test("prices: under a spending cap, a model only the gateway prices is accepted", async () => {
  const fresh = { data: [row("google/gemini-9.1-flash", 1e-6, 2e-6)] };
  await withEnv({ ...discover, NOEMI_PRICE_SOURCE: undefined, NOEMI_PRICE_TABLE: undefined }, () =>
    withFetch(priced(fresh), async () => {
      const result = await compileText(architect, { provider: "gemini", requirePrice: true });
      assert.equal(result.ok, true);
      assert.equal(result.run.model, "gemini-9.1-flash");
      assert.equal(result.run.usage.costUsd, 3);
    }));
});

test("prices: NOEMI_PRICE_SOURCE=table never asks the gateway for prices", async () => {
  const fake = recordFetch(async (url) => {
    assert.ok(!isCatalogue(url), "no catalogue request");
    return sseResponse([geminiBody("ok")]);
  });
  await withEnv({ ...discover, GEMINI_MODEL: "gemini-3.8-flash", NOEMI_PRICE_SOURCE: "table" }, () =>
    withFetch(fake, async () => {
      assert.equal((await compileText(architect, { provider: "gemini" })).ok, true);
    }));
});

test("prices: NOEMI_PRICE_SOURCE is validated, and stops the server at startup", () => {
  assert.equal(loadPriceSource({}), "gateway");
  assert.equal(loadPriceSource({ NOEMI_PRICE_SOURCE: "table" }), "table");
  assert.throws(() => loadPriceSource({ NOEMI_PRICE_SOURCE: "litellm" }), { code: "PROVIDER_CONFIG" });
  const server = { NOEMI_STUDIO_TOKEN: "t".repeat(40), NOEMI_HTTP_ALLOWED_HOSTS: "example.com" };
  assert.doesNotThrow(() => loadServerConfig(server));
  assert.throws(
    () => loadServerConfig({ ...server, NOEMI_PRICE_SOURCE: "litellm" }),
    (e) => e.code === "SERVER_CONFIG" && /NOEMI_PRICE_SOURCE/.test(e.message),
  );
});

test("catalogue: concurrent reads share one request, a failure is not cached, keys don't share", async () => {
  let fail = true;
  const fake = recordFetch(async () => (fail ? errorResponse(503) : jsonResponse(CATALOGUE)));
  await withFetch(fake, async () => {
    await assert.rejects(() => loadCatalogue(config));
    fail = false;
    await Promise.all([loadCatalogue(config), loadCatalogue(config), loadCatalogue(config)]);
    assert.equal(fake.calls.length, 2, "the failure is retried; three concurrent reads make one request");
    await loadCatalogue({ ...config, apiKey: "other-key" });
    assert.equal(fake.calls.length, 3, "another key gets its own catalogue");
  });
});
