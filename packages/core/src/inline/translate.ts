import type { Drafts } from './editor';
import type { Files, TranslationRequests } from './project';

// English translates best, so it's the source whenever it has a text.
const PREFERRED_SOURCES = ['en', 'en-us', 'en-gb'];

// The backend rejects bigger requests, see its routes/projects/translations.rs.
const MAX_TRANSLATIONS_PER_REQUEST = 400;
const MAX_CHARACTERS_PER_REQUEST = 100_000;

export const isMissing = (value: unknown): boolean =>
  value === undefined || value === '';

/** What a key shows in a locale: its draft, else its saved value. */
export function valueOf(
  files: Files,
  drafts: Drafts,
  locale: string,
  key: string,
): unknown {
  return drafts[locale]?.[key] ?? files[locale]?.[key];
}

/**
 * Asks for every locale of `keys` that has no text yet, from English if it has
 * one, else the first locale that does. Variants aren't plain text, so they're
 * neither translated nor a source.
 */
export function translationRequests(
  files: Files,
  drafts: Drafts,
  keys: Iterable<string>,
): TranslationRequests {
  const locales = Object.keys(files).toSorted();
  const preferred = PREFERRED_SOURCES.flatMap((source) =>
    locales.filter((locale) => locale.toLowerCase() === source),
  );
  const sources = [
    ...preferred,
    ...locales.filter((l) => !preferred.includes(l)),
  ];
  const requests: TranslationRequests = {};
  for (const key of keys) {
    const value = (locale: string) => valueOf(files, drafts, locale, key);
    const targets = locales.filter((locale) => isMissing(value(locale)));
    const lang = sources.find((locale) => {
      const source = value(locale);
      return typeof source === 'string' && source !== '';
    });
    if (targets.length > 0 && lang !== undefined) {
      requests[key] = { lang, source: String(value(lang)), targets };
    }
  }
  return requests;
}

/** Counted like the backend meters it: source code points, once per target. */
export function characterCount(requests: TranslationRequests): number {
  return Object.values(requests).reduce(
    (sum, { source, targets }) =>
      sum + Array.from(source).length * targets.length,
    0,
  );
}

/** Splits per key and target, so one key's locales can land in different chunks. */
export function chunkRequests(
  requests: TranslationRequests,
): TranslationRequests[] {
  const chunks: TranslationRequests[] = [];
  let chunk: TranslationRequests = {};
  let translations = 0;
  let characters = 0;
  for (const [key, { lang, source, targets }] of Object.entries(requests)) {
    const length = Array.from(source).length;
    for (const target of targets) {
      if (
        translations > 0 &&
        (translations === MAX_TRANSLATIONS_PER_REQUEST ||
          characters + length > MAX_CHARACTERS_PER_REQUEST)
      ) {
        chunks.push(chunk);
        chunk = {};
        translations = 0;
        characters = 0;
      }
      const request = (chunk[key] ??= { lang, source, targets: [] });
      request.targets.push(target);
      translations += 1;
      characters += length;
    }
  }
  if (translations > 0) chunks.push(chunk);
  return chunks;
}
