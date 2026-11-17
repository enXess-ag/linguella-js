import { describe, expect, it } from 'vitest';
import type { EditorState } from '@linguella/core/internal';

import { buildRows, groupDuplicates } from './rows';

const editor = (state: Partial<EditorState>): EditorState => ({
  editing: false,
  files: null,
  duplicates: {},
  loadError: null,
  selected: null,
  drafts: {},
  submitting: false,
  submitError: null,
  submitted: false,
  translating: false,
  translateError: null,
  machine: {},
  ...state,
});

describe('buildRows', () => {
  it('shows drafts over saved texts and marks the edited and AI ones', () => {
    const rows = buildRows(
      editor({
        files: { en: { b: 'B', a: 'A' }, de: { a: 'A-de' } },
        drafts: { de: { b: 'B-de', new: 'Neu' } },
        machine: { de: { b: 'B-de' } },
      }),
      ['en', 'de'],
    );
    expect(rows.map((row) => row.key)).toEqual(['a', 'b', 'new']);
    expect(rows[1]).toMatchObject({
      values: { en: 'B', de: 'B-de' },
      edited: new Set(['de']),
      ai: new Set(['de']),
    });
  });

  it('lists the other keys with the same text, except for edited cells', () => {
    const rows = buildRows(
      editor({
        files: { en: { a: 'Save', b: 'Save', c: 'Save' } },
        duplicates: { en: [['a', 'b', 'c']] },
        drafts: { en: { c: 'Store' } },
      }),
      ['en'],
    );
    expect(rows.map((row) => row.duplicates)).toEqual([
      { en: ['b', 'c'] },
      { en: ['a', 'c'] },
      {},
    ]);
  });
});

const row = (key: string, others: string[] = []) => ({
  key,
  values: {},
  edited: new Set<string>(),
  ai: new Set<string>(),
  duplicates: others.length > 0 ? { en: others } : {},
});

describe('groupDuplicates', () => {
  it('moves each linked group up behind its first key', () => {
    const grouped = groupDuplicates([
      row('a', ['z']),
      row('b'),
      row('m', ['z']),
      row('z', ['a', 'm']),
    ]);
    expect(grouped.map(({ key }) => key)).toEqual(['a', 'm', 'z', 'b']);
  });
});
