import { describe, expect, it } from 'vitest';

import {
  characterCount,
  chunkRequests,
  translationRequests,
} from './translate';

describe('translationRequests', () => {
  it('takes English as the source, else the first locale with a text', () => {
    const files = {
      de: { a: 'A-de', b: 'B-de', c: '' },
      en: { a: 'A-en' },
      fr: {},
    };
    expect(translationRequests(files, {}, ['a', 'b', 'c'])).toEqual({
      a: { lang: 'en', source: 'A-en', targets: ['fr'] },
      b: { lang: 'de', source: 'B-de', targets: ['en', 'fr'] },
    });
  });

  it('uses drafts and leaves variants alone', () => {
    const files = { de: { n: { one: 'Eins' } }, en: {}, fr: {} };
    const drafts = { en: { n: 'One', x: 'X' } };
    expect(translationRequests(files, drafts, ['n', 'x'])).toEqual({
      n: { lang: 'en', source: 'One', targets: ['fr'] },
      x: { lang: 'en', source: 'X', targets: ['de', 'fr'] },
    });
  });
});

describe('chunkRequests', () => {
  it('splits at 400 translations and at 100,000 characters', () => {
    const many = Object.fromEntries(
      Array.from({ length: 401 }, (_, i) => [
        `k${i}`,
        { lang: 'en', source: 'x', targets: ['de'] },
      ]),
    );
    expect(
      chunkRequests(many).map((chunk) => Object.keys(chunk).length),
    ).toEqual([400, 1]);

    const long = {
      k: { lang: 'en', source: 'x'.repeat(60_000), targets: ['de', 'fr'] },
    };
    const chunks = chunkRequests(long);
    expect(chunks.map((chunk) => chunk['k']?.targets)).toEqual([
      ['de'],
      ['fr'],
    ]);
    expect(characterCount(long)).toBe(120_000);
  });
});
