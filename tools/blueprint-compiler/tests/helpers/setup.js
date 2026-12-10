// Loaded via `node --import` before every test file (see package.json).
// Real backoff is 1s, 2s, 4s; tests keep the retry count but not the waiting.
// A test that needs other values sets them with withEnv().
process.env.AI_GW_RETRY_BASE_MS ??= "0";
// Price from the built-in table and pin Gemini, so a test's fake gateway only
// sees the calls it expects. Tests of discovery and gateway prices unset these.
process.env.NOEMI_PRICE_SOURCE ??= "table";
process.env.GEMINI_MODEL ??= "gemini-3.8-flash";
// Tests set AI_GW_API_KEY themselves. A vault key from `infisical run` must not
// leak in under the other name and reach a test's fake gateway.
delete process.env.AI_GW_API_TOKEN;
