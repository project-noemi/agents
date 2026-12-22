# AI Glossary (Golden Source)

Canonical, multilingual AI Glossary entries, JSON Schemas, and Claudia character references.

## Directory Layout

- `glossary/schema/entry-meta.schema.json` — JSON Schema (Draft 2020-12) for per-entry metadata (`meta.json`).
- `glossary/schema/entry-locale.schema.json` — JSON Schema (Draft 2020-12) for localized entry copy (`<locale>.json`).
- `glossary/entries/<slug>/meta.json` — Shared entry metadata, scheduling, taxonomy, related terms, and Claudia video metadata.
- `glossary/entries/<slug>/<locale>.json` — Localized copy for supported locales (`en`, `hu`, `de`, `fr`, `es`, `th`).
- `glossary/characters/claudia/` — Canonical Claudia character references and manifests (no MP4 binaries).

## Authoring Guide

1. Choose a lowercase kebab-case `slug` (for example `retrieval-augmented-generation`) and create `glossary/entries/<slug>/`.
2. Add `glossary/entries/<slug>/meta.json` conforming to `glossary/schema/entry-meta.schema.json`.
   - `slug` must match the folder name.
   - `relatedTerms` must reference existing entry slugs under `glossary/entries/`.
   - `publishAt` must be `YYYY-MM-DD` or an ISO-8601 date-time with `Z` or an explicit UTC offset (no timezone-less timestamps).
   - `dailyWordDate` must be `YYYY-MM-DD`.
3. Add one or more localized files `glossary/entries/<slug>/<locale>.json` (`en`, `hu`, `de`, `fr`, `es`, `th`) conforming to `glossary/schema/entry-locale.schema.json`.
   - `slug` must match the folder name and `locale` must match the filename stem.
   - `socialCopy` must contain publication-ready copy with no placeholder tokens (such as `[BLOG LINK]`, `[URL]`, or `TBD`).
4. Validate locally before committing:

```bash
npm run validate:glossary
```

## Static Visibility Rule

Static sites and downstream consumers must only publish a localized glossary entry when **all** of the following hold at build time:

```js
meta.draft === false &&
locale.draft === false &&
max(meta.publishAt, locale.publishAt) <= buildTime
```

- A date-only `publishAt` (`YYYY-MM-DD`) represents `YYYY-MM-DDT00:00:00Z`.
- Either `meta.draft: true` or `locale.draft: true` hides the entry from static output.

## Claudia Media Policy

- **No MP4 binaries in git.** Video, thumbnail, and caption binaries must never be committed to this repository.
- **Approved media host:** All non-empty `video.assets.<locale>.{videoUrl,thumbnailUrl,captionsUrl}` values must start with `https://media.project-noemi.com/`. Use an empty string `""` when an asset is not yet published.
- **Character consistency:** `video.character` must always be `"claudia"`.
