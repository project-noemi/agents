import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_ONLY_RE = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;
const PUBLISH_AT_RE =
  /^([0-9]{4})-([0-9]{2})-([0-9]{2})(?:T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.[0-9]+)?(Z|([+-])([0-9]{2}):([0-9]{2})))?$/;

const SUPPORTED_LOCALES = new Set(['en', 'hu', 'de', 'fr', 'es', 'th']);
const DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced']);
const VIDEO_STATUSES = new Set(['planned', 'draft', 'ready', 'published']);
const APPROVED_MEDIA_HOST = 'https://media.project-noemi.com/';

const META_KEYS = new Set([
  'slug',
  'category',
  'difficulty',
  'relatedTerms',
  'draft',
  'publishAt',
  'dailyWordDate',
  'video',
]);

const VIDEO_KEYS = new Set([
  'character',
  'status',
  'aspectRatio',
  'durationSec',
  'visualPrompt',
  'claudiaScene',
  'assets',
]);

const ASSET_KEYS = new Set(['videoUrl', 'thumbnailUrl', 'captionsUrl']);

const LOCALE_KEYS = new Set([
  'slug',
  'locale',
  'draft',
  'publishAt',
  'term',
  'shortDefinition',
  'plainExplanation',
  'example',
  'videoScript',
  'socialCopy',
]);

const VIDEO_SCRIPT_KEYS = new Set(['hook', 'body', 'cta']);
const SOCIAL_COPY_REQUIRED_KEYS = ['linkedin', 'facebook', 'instagram'];
const SOCIAL_COPY_OPTIONAL_KEYS = ['x', 'youtube'];
const SOCIAL_COPY_KEYS = new Set([...SOCIAL_COPY_REQUIRED_KEYS, ...SOCIAL_COPY_OPTIONAL_KEYS]);

const PLACEHOLDER_PATTERNS = [
  /\[(?:BLOG\s+LINK|URL|LINK|TBD|TODO|PLACEHOLDER|INSERT[^\]]*)\]/i,
  /<(?:BLOG\s+LINK|URL|LINK|TBD|TODO|PLACEHOLDER)>/i,
  /\{\{[^}]+\}\}/,
  /\b(?:TBD|TODO|FIXME|PLACEHOLDER)\b/i,
];

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidCalendarDate(year, month, day) {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isValidDateOnly(value) {
  if (typeof value !== 'string') {
    return false;
  }
  const match = DATE_ONLY_RE.exec(value);
  if (!match) {
    return false;
  }
  return isValidCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

function isValidPublishAt(value) {
  if (typeof value !== 'string') {
    return false;
  }
  const match = PUBLISH_AT_RE.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isValidCalendarDate(year, month, day)) {
    return false;
  }
  if (match[4] !== undefined) {
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6]);
    if (hour > 23 || minute > 59 || second > 59) {
      return false;
    }
    if (match[7] !== 'Z') {
      const offsetHour = Number(match[9]);
      const offsetMinute = Number(match[10]);
      if (offsetHour > 23 || offsetMinute > 59) {
        return false;
      }
    }
  }
  return true;
}

function isValidMediaUrl(value) {
  if (typeof value !== 'string') {
    return false;
  }
  if (value === '') {
    return true;
  }
  return value.startsWith(APPROVED_MEDIA_HOST) && value.length > APPROVED_MEDIA_HOST.length;
}

function findPlaceholderToken(text) {
  for (const pattern of PLACEHOLDER_PATTERNS) {
    const match = pattern.exec(text);
    if (match) {
      return match[0];
    }
  }
  return null;
}

function checkAllowedKeys(obj, allowedKeys, label, errors) {
  for (const key of Object.keys(obj)) {
    if (!allowedKeys.has(key)) {
      errors.push(`${label}: unexpected property "${key}"`);
    }
  }
}

function findMp4Files(dir, results = []) {
  if (!fs.existsSync(dir)) {
    return results;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findMp4Files(fullPath, results);
    } else if (entry.name.toLowerCase().endsWith('.mp4')) {
      results.push(fullPath);
    }
  }
  return results;
}

function readJsonFile(filePath, label, errors) {
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    errors.push(`${label}: unable to read file (${err.message})`);
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    errors.push(`${label}: invalid JSON (${err.message})`);
    return null;
  }
}

function validateSchemas(schemaDir, errors) {
  if (!fs.existsSync(schemaDir) || !fs.statSync(schemaDir).isDirectory()) {
    errors.push(`schema directory missing: ${schemaDir}`);
    return 0;
  }

  const schemaFiles = fs
    .readdirSync(schemaDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.schema.json'))
    .map((entry) => entry.name)
    .sort();

  for (const requiredSchema of ['entry-meta.schema.json', 'entry-locale.schema.json']) {
    if (!schemaFiles.includes(requiredSchema)) {
      errors.push(`schema/${requiredSchema}: required schema file is missing`);
    }
  }

  for (const fileName of schemaFiles) {
    const fullPath = path.join(schemaDir, fileName);
    const parsed = readJsonFile(fullPath, `schema/${fileName}`, errors);
    if (parsed !== null && !isPlainObject(parsed)) {
      errors.push(`schema/${fileName}: schema root must be a JSON object`);
    }
  }

  return schemaFiles.length;
}

function validateMeta(meta, folderSlug, existingSlugs, label, errors) {
  if (!isPlainObject(meta)) {
    errors.push(`${label}: root must be a JSON object`);
    return;
  }

  checkAllowedKeys(meta, META_KEYS, label, errors);

  if (typeof meta.slug !== 'string' || !SLUG_RE.test(meta.slug)) {
    errors.push(`${label}: "slug" must be a lowercase kebab-case string`);
  } else if (meta.slug !== folderSlug) {
    errors.push(`${label}: "slug" ("${meta.slug}") must match folder name ("${folderSlug}")`);
  }

  if (!isNonEmptyString(meta.category)) {
    errors.push(`${label}: "category" must be a non-empty string`);
  }

  if (typeof meta.difficulty !== 'string' || !DIFFICULTIES.has(meta.difficulty)) {
    errors.push(`${label}: "difficulty" must be one of beginner, intermediate, advanced`);
  }

  if (!Array.isArray(meta.relatedTerms)) {
    errors.push(`${label}: "relatedTerms" must be an array of slug strings`);
  } else {
    const seenRelated = new Set();
    for (const term of meta.relatedTerms) {
      if (typeof term !== 'string' || !SLUG_RE.test(term)) {
        errors.push(`${label}: "relatedTerms" contains invalid slug "${String(term)}"`);
        continue;
      }
      if (seenRelated.has(term)) {
        errors.push(`${label}: "relatedTerms" contains duplicate slug "${term}"`);
      }
      seenRelated.add(term);
      if (term === folderSlug) {
        errors.push(`${label}: "relatedTerms" must not reference itself ("${term}")`);
      } else if (!existingSlugs.has(term)) {
        errors.push(`${label}: "relatedTerms" references non-existent entry slug "${term}"`);
      }
    }
  }

  if (typeof meta.draft !== 'boolean') {
    errors.push(`${label}: "draft" must be a boolean`);
  }

  if (!isValidPublishAt(meta.publishAt)) {
    errors.push(`${label}: "publishAt" must be YYYY-MM-DD or ISO-8601 date-time with Z or explicit UTC offset`);
  }

  if (!isValidDateOnly(meta.dailyWordDate)) {
    errors.push(`${label}: "dailyWordDate" must be a valid YYYY-MM-DD date`);
  }

  if (!isPlainObject(meta.video)) {
    errors.push(`${label}: "video" must be an object`);
    return;
  }

  const videoLabel = `${label}.video`;
  checkAllowedKeys(meta.video, VIDEO_KEYS, videoLabel, errors);

  if (meta.video.character !== 'claudia') {
    errors.push(`${videoLabel}: "character" must be "claudia"`);
  }

  if (typeof meta.video.status !== 'string' || !VIDEO_STATUSES.has(meta.video.status)) {
    errors.push(`${videoLabel}: "status" must be one of planned, draft, ready, published`);
  }

  if (!isNonEmptyString(meta.video.aspectRatio)) {
    errors.push(`${videoLabel}: "aspectRatio" must be a non-empty string`);
  }

  if (
    typeof meta.video.durationSec !== 'number' ||
    !Number.isFinite(meta.video.durationSec) ||
    meta.video.durationSec <= 0
  ) {
    errors.push(`${videoLabel}: "durationSec" must be a positive number`);
  }

  if (typeof meta.video.visualPrompt !== 'string') {
    errors.push(`${videoLabel}: "visualPrompt" must be a string`);
  }

  if (typeof meta.video.claudiaScene !== 'string') {
    errors.push(`${videoLabel}: "claudiaScene" must be a string`);
  }

  if (!isPlainObject(meta.video.assets)) {
    errors.push(`${videoLabel}: "assets" must be an object mapping locale to asset URLs`);
    return;
  }

  for (const [assetLocale, assetObj] of Object.entries(meta.video.assets)) {
    const assetLabel = `${videoLabel}.assets.${assetLocale}`;
    if (!SUPPORTED_LOCALES.has(assetLocale)) {
      errors.push(`${assetLabel}: unsupported locale "${assetLocale}"`);
      continue;
    }
    if (!isPlainObject(assetObj)) {
      errors.push(`${assetLabel}: must be an object`);
      continue;
    }
    checkAllowedKeys(assetObj, ASSET_KEYS, assetLabel, errors);
    for (const urlField of ASSET_KEYS) {
      if (!isValidMediaUrl(assetObj[urlField])) {
        errors.push(`${assetLabel}.${urlField}: must be "" or start with "${APPROVED_MEDIA_HOST}"`);
      }
    }
  }
}

function validateLocaleEntry(entry, folderSlug, fileLocale, label, errors) {
  if (!isPlainObject(entry)) {
    errors.push(`${label}: root must be a JSON object`);
    return;
  }

  checkAllowedKeys(entry, LOCALE_KEYS, label, errors);

  if (typeof entry.slug !== 'string' || !SLUG_RE.test(entry.slug)) {
    errors.push(`${label}: "slug" must be a lowercase kebab-case string`);
  } else if (entry.slug !== folderSlug) {
    errors.push(`${label}: "slug" ("${entry.slug}") must match folder name ("${folderSlug}")`);
  }

  if (typeof entry.locale !== 'string' || !SUPPORTED_LOCALES.has(entry.locale)) {
    errors.push(`${label}: "locale" must be one of en, hu, de, fr, es, th`);
  } else if (entry.locale !== fileLocale) {
    errors.push(`${label}: "locale" ("${entry.locale}") must match filename ("${fileLocale}.json")`);
  }

  if (typeof entry.draft !== 'boolean') {
    errors.push(`${label}: "draft" must be a boolean`);
  }

  if (!isValidPublishAt(entry.publishAt)) {
    errors.push(`${label}: "publishAt" must be YYYY-MM-DD or ISO-8601 date-time with Z or explicit UTC offset`);
  }

  for (const field of ['term', 'shortDefinition', 'plainExplanation', 'example']) {
    if (!isNonEmptyString(entry[field])) {
      errors.push(`${label}: "${field}" must be a non-empty string`);
    }
  }

  if (!isPlainObject(entry.videoScript)) {
    errors.push(`${label}: "videoScript" must be an object`);
  } else {
    const scriptLabel = `${label}.videoScript`;
    checkAllowedKeys(entry.videoScript, VIDEO_SCRIPT_KEYS, scriptLabel, errors);
    for (const field of VIDEO_SCRIPT_KEYS) {
      if (!isNonEmptyString(entry.videoScript[field])) {
        errors.push(`${scriptLabel}: "${field}" must be a non-empty string`);
      }
    }
  }

  if (!isPlainObject(entry.socialCopy)) {
    errors.push(`${label}: "socialCopy" must be an object`);
  } else {
    const socialLabel = `${label}.socialCopy`;
    checkAllowedKeys(entry.socialCopy, SOCIAL_COPY_KEYS, socialLabel, errors);
    for (const field of SOCIAL_COPY_REQUIRED_KEYS) {
      if (!isNonEmptyString(entry.socialCopy[field])) {
        errors.push(`${socialLabel}: "${field}" must be a non-empty string`);
      } else {
        const placeholder = findPlaceholderToken(entry.socialCopy[field]);
        if (placeholder) {
          errors.push(`${socialLabel}.${field}: contains disallowed placeholder token "${placeholder}"`);
        }
      }
    }
    for (const field of SOCIAL_COPY_OPTIONAL_KEYS) {
      if (entry.socialCopy[field] !== undefined) {
        if (typeof entry.socialCopy[field] !== 'string') {
          errors.push(`${socialLabel}: "${field}" must be a string when provided`);
        } else {
          const placeholder = findPlaceholderToken(entry.socialCopy[field]);
          if (placeholder) {
            errors.push(`${socialLabel}.${field}: contains disallowed placeholder token "${placeholder}"`);
          }
        }
      }
    }
  }
}

export function validateGlossary(glossaryDir) {
  const errors = [];
  const schemaDir = path.join(glossaryDir, 'schema');
  const entriesDir = path.join(glossaryDir, 'entries');

  const schemaCount = validateSchemas(schemaDir, errors);

  for (const mp4File of findMp4Files(glossaryDir)) {
    const rel = path.relative(glossaryDir, mp4File);
    errors.push(`${rel}: MP4 binary files are prohibited in git (host media at ${APPROVED_MEDIA_HOST})`);
  }

  if (!fs.existsSync(entriesDir) || !fs.statSync(entriesDir).isDirectory()) {
    errors.push(`entries directory missing: ${entriesDir}`);
    return { ok: false, errors, schemaCount, entryCount: 0, localeCount: 0 };
  }

  const rawEntries = fs.readdirSync(entriesDir, { withFileTypes: true });
  const entryDirs = [];

  for (const dirent of rawEntries) {
    if (dirent.name === '.gitkeep') {
      continue;
    }
    if (!dirent.isDirectory()) {
      errors.push(`entries/${dirent.name}: unexpected file in glossary/entries/ (expected <slug>/ directory)`);
      continue;
    }
    entryDirs.push(dirent.name);
  }

  entryDirs.sort();
  const existingSlugs = new Set(entryDirs);
  let localeCount = 0;

  for (const folderSlug of entryDirs) {
    const entryDirPath = path.join(entriesDir, folderSlug);
    if (!SLUG_RE.test(folderSlug)) {
      errors.push(`entries/${folderSlug}: folder name must be lowercase kebab-case`);
    }

    const metaPath = path.join(entryDirPath, 'meta.json');
    if (!fs.existsSync(metaPath)) {
      errors.push(`entries/${folderSlug}: missing required meta.json`);
    } else {
      const meta = readJsonFile(metaPath, `entries/${folderSlug}/meta.json`, errors);
      if (meta !== null) {
        validateMeta(meta, folderSlug, existingSlugs, `entries/${folderSlug}/meta.json`, errors);
      }
    }

    const files = fs.readdirSync(entryDirPath, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const dirent of files) {
      if (dirent.name === 'meta.json' || dirent.name === '.gitkeep') {
        continue;
      }
      if (!dirent.isFile() || !dirent.name.endsWith('.json')) {
        errors.push(
          `entries/${folderSlug}/${dirent.name}: unexpected entry file (expected meta.json or <locale>.json)`,
        );
        continue;
      }
      const fileLocale = dirent.name.slice(0, -'.json'.length);
      if (!SUPPORTED_LOCALES.has(fileLocale)) {
        errors.push(
          `entries/${folderSlug}/${dirent.name}: unsupported locale filename "${fileLocale}" (expected en, hu, de, fr, es, th)`,
        );
        continue;
      }
      const localePath = path.join(entryDirPath, dirent.name);
      const localeData = readJsonFile(localePath, `entries/${folderSlug}/${dirent.name}`, errors);
      if (localeData !== null) {
        validateLocaleEntry(localeData, folderSlug, fileLocale, `entries/${folderSlug}/${dirent.name}`, errors);
      }
      localeCount += 1;
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    schemaCount,
    entryCount: entryDirs.length,
    localeCount,
  };
}

function main() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const defaultGlossaryDir = path.resolve(scriptDir, '..', 'glossary');
  const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : defaultGlossaryDir;

  const result = validateGlossary(targetDir);
  if (!result.ok) {
    console.error(`Glossary validation failed with ${result.errors.length} error(s):`);
    for (const error of result.errors) {
      console.error(`  - ${error}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(
    `Glossary validation passed (${result.schemaCount} schema(s), ${result.entryCount} entry(ies), ${result.localeCount} locale file(s)).`,
  );
}

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main();
}
