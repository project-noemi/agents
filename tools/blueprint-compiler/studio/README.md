# NoéMI Studio

Browser playground for the Blueprint Compiler. Two pages, linked from the app bar:

- **Studio** (Sprint 4, REQUIREMENTS.md §2.2): author, save, run a blueprint and stream the result.
- **Arena** (Sprint 5, REQUIREMENTS.md §2.3): pick a saved blueprint, type a prompt, run it on every provider.
  Provider columns sit side by side with latency, tokens and cost, above a scoreboard table.

Scaffolded from the official Vite `react-ts` template with Tailwind added. Styling follows the contributor
[UI style guide](../../../docs/contributing/ui-style-guide.md): `src/index.css` imports
[`ui-tokens.css`](../../../docs/contributing/ui-tokens.css) from `docs/` so the tokens have one source, and
Tailwind is used for layout only.

It has its own `package.json`. Do not add its dependencies to the repository root.

```bash
cd tools/blueprint-compiler/studio
npm install
npm run dev     # local dev server, offline mock backend
npm test        # component tests (Vitest, offline)
npm run build   # type-check and build to dist/
npm run lint
```

## Layout

| Path | What it is |
|---|---|
| `src/api/types.ts` | The contract with the backend: request, result and stream event shapes (mirrors `src/ir.js` and `compile.js`) |
| `src/api/http.ts` | Adapter for the real Studio server. The routes are kept in this one file |
| `src/api/mock.ts` | Offline stand-in so the UI works before the server exists. Its checks are approximate; the real compiler is the authority |
| `src/api/index.ts` | Picks the adapter |
| `src/App.tsx` | App bar and the switch between `#/` (Studio) and `#/arena` (Arena) |
| `src/pages/` | `StudioPage`, `ArenaPage` |
| `src/state.ts` | Studio form and run state |
| `src/arena.ts` | Arena state: the stream reducer, number formats and scoreboard order |
| `src/components/` | `BlueprintForm`, `BlueprintTable` (open / rename / delete), `RunTable` (run history), `ValidationPanel`, `StreamView`, `ErrorList`, `ArenaForm`, `ArenaColumns`, `Scoreboard`, `StatusChip`, `Icon` |

## Arena routes

The Arena page calls two routes. Their shapes are in `src/api/types.ts`.

**`POST /api/arena`** with body `{ blueprintId, prompt }`. The response is server-sent events, one
`data: <json>` block per event, as for `/api/run`:

| Event | Meaning |
|---|---|
| `{ type: 'arena', id, blueprint, providers }` | First event: the compiled blueprint id and the providers that will run |
| `{ type: 'start', provider, model? }` | That provider started |
| `{ type: 'token', provider, text }` | Streamed text. Providers interleave |
| `{ type: 'done', provider, model?, usage }` | That provider finished. `usage` is `{ inputTokens, outputTokens, latencyMs, costUsd }` |
| `{ type: 'failed', provider, stage, errors }` | That provider failed. No fallback; the others carry on |
| `{ type: 'error', stage, errors }` | The whole run failed before any provider ran |
| `{ type: 'end', id }` | Every provider finished and the run is saved |

A non-2xx response shows its JSON `message` as an error alert.

**`GET /api/arena/scoreboard`** returns one row per provider:
`{ provider, runs, ok, failed, avgLatencyMs, inputTokens, outputTokens, costUsd }`. `avgLatencyMs` is over
successful answers and is `null` when there are none. The page ranks rows by success rate, then average latency.

The offline mock answers only for the `mock` provider, as it does on the Studio page. It records Gemini and xAI
as failed, because they need the server.

## Running against the Studio server

`npm run dev` uses the offline mock backend: no server is needed, everything is kept in memory, and a page
refresh resets it. The header says "Backend: offline mock (no server)". The mock answers only for the `mock`
provider.

To save blueprints to disk and run live providers, start the Studio server (`../src/server.js`) and point the
UI at it. Use two terminals.

**Terminal 1, the server**, from `tools/blueprint-compiler/`:

```bash
NOEMI_HTTP_ALLOWED_HOSTS=raw.githubusercontent.com npm run studio
```

It prints `Studio server listening on http://127.0.0.1:8787`. It refuses to start without
`NOEMI_HTTP_ALLOWED_HOSTS` or `NOEMI_STUDIO_TOKEN`, which is deliberate.

**Terminal 2, the UI**, from `tools/blueprint-compiler/studio/`:

```bash
VITE_STUDIO_BACKEND=http npm run dev
```

Open the address Vite prints (usually `http://localhost:5173`). The header should say "Backend: Studio server".
In dev, Vite forwards `/api` to `STUDIO_API_URL` (default `http://127.0.0.1:8787`).

### The token

Both processes need the same `NOEMI_STUDIO_TOKEN` (a secret, at least 32 characters). The Vite proxy adds
`Authorization: Bearer …` to every `/api` request on the Node side, so the token is never in the bundle or the
page. Never give it a `VITE_` prefix: Vite ships those variables to the browser. Without it, every call except
`/api/health` returns 401 "Missing or invalid bearer token."

- **Shared or live use:** start both commands under the vault, for example
  `infisical run --env=dev -- npm run studio` and `infisical run --env=dev -- npm run dev`.
- **Offline, on your own machine:** a throwaway token is fine. Set it in each terminal and do not put it in a file.

  ```bash
  export NOEMI_STUDIO_TOKEN=<throwaway value, e.g. from openssl rand -hex 32>
  ```

  ```powershell
  $env:NOEMI_STUDIO_TOKEN = "<throwaway value>"
  $env:NOEMI_HTTP_ALLOWED_HOSTS = "raw.githubusercontent.com"   # Terminal 1
  $env:VITE_STUDIO_BACKEND = "http"                             # Terminal 2
  ```

  ```bat
  set NOEMI_STUDIO_TOKEN=<throwaway value>
  set NOEMI_HTTP_ALLOWED_HOSTS=raw.githubusercontent.com
  set VITE_STUDIO_BACKEND=http
  ```

`VITE_STUDIO_BACKEND` and `STUDIO_API_URL` are configuration, not secrets. Gateway keys stay on the server;
nothing in the browser needs or receives them.

### Quick check that saving works

1. Paste a persona into the editor, for example `../fixtures/architect.core.md`.
2. Enter a name and click **Save as new**.
3. Refresh the page. The blueprint is still in the table, and `tools/blueprint-compiler/data/` holds an
   `<id>.json` file.
4. Run it with provider `mock`. A row appears under **Run history**.
