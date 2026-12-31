'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validateGlossary } = require('../scripts/validate-glossary.mjs');

const REPO_GLOSSARY = path.resolve(__dirname, '..', 'glossary');
const ENTRY_META_SCHEMA = fs.readFileSync(path.join(REPO_GLOSSARY, 'schema', 'entry-meta.schema.json'), 'utf8');
const ENTRY_LOCALE_SCHEMA = fs.readFileSync(path.join(REPO_GLOSSARY, 'schema', 'entry-locale.schema.json'), 'utf8');

function createTempGlossary() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glossary-test-'));
  fs.mkdirSync(path.join(dir, 'schema'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'entries'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'schema', 'entry-meta.schema.json'), ENTRY_META_SCHEMA);
  fs.writeFileSync(path.join(dir, 'schema', 'entry-locale.schema.json'), ENTRY_LOCALE_SCHEMA);
  fs.writeFileSync(path.join(dir, 'entries', '.gitkeep'), '');
  return dir;
}

function makeValidMeta(slug, overrides = {}) {
  return {
    slug,
    category: 'Foundations',
    difficulty: 'beginner',
    relatedTerms: [],
    draft: false,
    publishAt: '2026-12-22',
    dailyWordDate: '2026-12-22',
    video: {
      character: 'claudia',
      status: 'planned',
      aspectRatio: '9:16',
      durationSec: 45,
      visualPrompt: 'Claudia explains the concept with clean diagrams.',
      claudiaScene: 'studio-desk-neutral',
      assets: {
        en: {
          videoUrl: '',
          thumbnailUrl: 'https://media.project-noemi.com/glossary/thumb.webp',
          captionsUrl: '',
        },
      },
    },
    ...overrides,
  };
}

function makeValidLocale(slug, locale = 'en', overrides = {}) {
  return {
    slug,
    locale,
    draft: false,
    publishAt: '2026-12-22T09:00:00Z',
    term: 'Prompt Engineering',
    shortDefinition: 'Designing clear instructions to guide model behavior.',
    plainExplanation: 'Prompt engineering structures context, constraints, and examples so AI output is reliable.',
    example: 'Specifying output JSON keys and refusal rules before asking for a summary.',
    videoScript: {
      hook: 'Ever wonder why small wording changes transform AI answers?',
      body: 'Prompt engineering turns vague asks into structured instructions with clear boundaries.',
      cta: 'Follow for tomorrow’s AI term.',
    },
    socialCopy: {
      linkedin: 'Prompt engineering turns ambiguous asks into repeatable workflows.',
      facebook: 'Learn how clear instructions improve AI accuracy.',
      instagram: 'Better prompts lead to better AI outputs.',
      x: 'Prompt engineering = clear context + clear constraints.',
    },
    ...overrides,
  };
}

function writeEntry(rootDir, slug, meta, locales = {}) {
  const entryDir = path.join(rootDir, 'entries', slug);
  fs.mkdirSync(entryDir, { recursive: true });
  fs.writeFileSync(path.join(entryDir, 'meta.json'), JSON.stringify(meta, null, 2));
  for (const [locale, content] of Object.entries(locales)) {
    fs.writeFileSync(path.join(entryDir, `${locale}.json`), JSON.stringify(content, null, 2));
  }
}

test('repository glossary passes with 0 entries and valid schemas', () => {
  const result = validateGlossary(REPO_GLOSSARY);
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.equal(result.schemaCount, 2);
  assert.equal(result.entryCount, 0);
  assert.equal(result.localeCount, 0);
});

test('valid multi-entry glossary with relatedTerms and offsets passes', (t) => {
  const dir = createTempGlossary();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  writeEntry(
    dir,
    'prompt-engineering',
    makeValidMeta('prompt-engineering', { relatedTerms: ['context-window'], publishAt: '2026-12-22T08:00:00+01:00' }),
    { en: makeValidLocale('prompt-engineering', 'en') },
  );
  writeEntry(dir, 'context-window', makeValidMeta('context-window', { relatedTerms: ['prompt-engineering'] }), {
    hu: makeValidLocale('context-window', 'hu', { term: 'Kontextusablak' }),
  });

  const result = validateGlossary(dir);
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.equal(result.entryCount, 2);
  assert.equal(result.localeCount, 2);
});

test('rejects invalid schema JSON', (t) => {
  const dir = createTempGlossary();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'schema', 'entry-meta.schema.json'), '{not-json');

  const result = validateGlossary(dir);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('entry-meta.schema.json') && e.includes('invalid JSON')));
});

test('rejects slug mismatch, locale mismatch, and broken relatedTerms', (t) => {
  const dir = createTempGlossary();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  writeEntry(
    dir,
    'token-budget',
    makeValidMeta('token-budget', { slug: 'wrong-slug', relatedTerms: ['missing-term'] }),
    { en: makeValidLocale('token-budget', 'de') },
  );

  const result = validateGlossary(dir);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('must match folder name')));
  assert.ok(result.errors.some((e) => e.includes('non-existent entry slug "missing-term"')));
  assert.ok(result.errors.some((e) => e.includes('must match filename ("en.json")')));
});

test('rejects timezone-less publishAt, non-claudia character, and unapproved media host', (t) => {
  const dir = createTempGlossary();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const meta = makeValidMeta('agent-memory', {
    publishAt: '2026-12-22T10:00:00',
    video: {
      ...makeValidMeta('agent-memory').video,
      character: 'other-avatar',
      assets: {
        en: {
          videoUrl: 'https://cdn.example.com/video.mp4',
          thumbnailUrl: '',
          captionsUrl: '',
        },
      },
    },
  });
  writeEntry(dir, 'agent-memory', meta, { en: makeValidLocale('agent-memory', 'en') });

  const result = validateGlossary(dir);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('publishAt')));
  assert.ok(result.errors.some((e) => e.includes('"character" must be "claudia"')));
  assert.ok(result.errors.some((e) => e.includes('https://media.project-noemi.com/')));
});

test('rejects placeholder tokens in socialCopy and MP4 binaries in glossary', (t) => {
  const dir = createTempGlossary();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  writeEntry(dir, 'rag-basics', makeValidMeta('rag-basics'), {
    en: makeValidLocale('rag-basics', 'en', {
      socialCopy: {
        linkedin: 'Read more at [BLOG LINK]',
        facebook: 'Details coming TBD.',
        instagram: 'Visit [URL] today.',
      },
    }),
  });
  fs.writeFileSync(path.join(dir, 'entries', 'rag-basics', 'clip.mp4'), 'fake');

  const result = validateGlossary(dir);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('[BLOG LINK]')));
  assert.ok(result.errors.some((e) => e.includes('TBD')));
  assert.ok(result.errors.some((e) => e.includes('[URL]')));
  assert.ok(result.errors.some((e) => e.includes('MP4 binary files are prohibited')));
});
