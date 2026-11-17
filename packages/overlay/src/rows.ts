import type { EditorState } from '@linguella/core/internal';
import type { Row } from './Grid';

// Variants are objects; search their JSON so their text is still findable.
export const searchable = (value: unknown): string =>
  typeof value === 'string' ? value : (JSON.stringify(value) ?? '');

// Rows stay alphabetical, but each set of linked duplicates moves up behind its
// first key, following links across locales.
export function groupDuplicates(rows: Row[]): Row[] {
  const byKey = new Map(rows.map((row) => [row.key, row]));
  const placed = new Set<string>();
  const grouped: Row[] = [];
  for (const row of rows) {
    if (placed.has(row.key)) continue;
    const group = [row];
    placed.add(row.key);
    for (const current of group) {
      for (const key of Object.values(current.duplicates).flat()) {
        const other = byKey.get(key);
        if (!other || placed.has(key)) continue;
        placed.add(key);
        group.push(other);
      }
    }
    grouped.push(...group.toSorted((a, b) => a.key.localeCompare(b.key)));
  }
  return grouped;
}

/** One row per key in the files or the drafts, alphabetical, with the texts in `locales`. */
export function buildRows(
  { files, drafts, machine, duplicates: groups }: EditorState,
  locales: string[],
): Row[] {
  // Locale → key → the other keys of its group.
  const sameText = Object.fromEntries(
    Object.entries(groups).map(([locale, sets]) => [
      locale,
      new Map(
        sets.flatMap((group) =>
          group.map((key) => [key, group.filter((other) => other !== key)]),
        ),
      ),
    ]),
  );
  // Draft keys too: a key can be new, typed in the edit card.
  const keys = [
    ...new Set(
      [...Object.values(files ?? {}), ...Object.values(drafts)].flatMap(
        (texts) => Object.keys(texts),
      ),
    ),
  ].toSorted((a, b) => a.localeCompare(b));
  return keys.map((key) => {
    const values: Record<string, unknown> = {};
    const edited = new Set<string>();
    const ai = new Set<string>();
    const duplicates: Record<string, readonly string[]> = {};
    for (const locale of locales) {
      const draft = drafts[locale]?.[key];
      values[locale] = draft ?? files?.[locale]?.[key];
      if (draft !== undefined) {
        edited.add(locale);
        if (machine[locale]?.[key] === draft) ai.add(locale);
        continue;
      }
      // Linguella's groups describe saved texts, so edited cells skip them.
      const others = sameText[locale]?.get(key);
      if (others) duplicates[locale] = others;
    }
    return { key, values, edited, ai, duplicates };
  });
}
