/** @jsxImportSource preact */
import type { VNode } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { characterCount, translationRequests } from '@linguella/core/internal';
import { canTranslate, type Filter, useOverlay } from './context';
import { Grid, isMissing } from './Grid';
import { buildRows, groupDuplicates, searchable } from './rows';
import { SubmitRow } from './SubmitRow';

const FILTERS: Array<[Filter, string]> = [
  ['all', 'All'],
  ['missing', 'Missing'],
  ['duplicates', 'Duplicates'],
  ['edited', 'Edited'],
];

/** Every key in every locale, in a drawer like the table in the Linguella web app. */
export function Table(): VNode | null {
  const {
    runtime,
    snapshot,
    setTable,
    filter: status,
    setFilter: setStatus,
  } = useOverlay();
  const [query, setQuery] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    if (target === null) return;
    const timer = setTimeout(() => setTarget(null), 2000);
    return () => clearTimeout(timer);
  }, [target]);

  const api = runtime.editor;
  const editor = snapshot.editor;
  if (!api || !editor) return null;
  const { files, drafts } = editor;

  const sorted = Object.keys(files ?? {}).toSorted();
  const current = snapshot.locale;
  const locales = sorted.includes(current)
    ? [current, ...sorted.filter((locale) => locale !== current)]
    : sorted;
  const rows = buildRows(editor, locales);
  const keys = rows.map((row) => row.key);

  const search = query.trim().toLowerCase();
  const matching = rows.filter((row) => {
    if (status === 'edited' && row.edited.size === 0) return false;
    if (status === 'duplicates' && Object.keys(row.duplicates).length === 0)
      return false;
    if (
      status === 'missing' &&
      !locales.some((locale) => isMissing(row.values[locale]))
    )
      return false;
    return (
      search === '' ||
      row.key.toLowerCase().includes(search) ||
      locales.some((locale) =>
        searchable(row.values[locale]).toLowerCase().includes(search),
      )
    );
  });
  const shown = status === 'duplicates' ? groupDuplicates(matching) : matching;
  const complete = rows.filter((row) =>
    locales.every((locale) => !isMissing(row.values[locale])),
  ).length;
  const percent =
    rows.length > 0 ? Math.round((complete / rows.length) * 100) : 100;

  const canUseAi = canTranslate(snapshot) && files !== null;
  const requests = canUseAi ? translationRequests(files, drafts, keys) : {};
  const translations = Object.values(requests).reduce(
    (sum, { targets }) => sum + targets.length,
    0,
  );
  // Keys with a gap but no text to translate from.
  const skipped = rows.filter(
    (row) =>
      !Object.hasOwn(requests, row.key) &&
      locales.some((locale) => isMissing(row.values[locale])),
  ).length;

  // The first text on the page for each key.
  const anchors = new Map<string, Element>();
  for (const [element, { message }] of runtime.rendered) {
    const key = runtime.config.resolveId(message);
    if (element.isConnected && !anchors.has(key)) anchors.set(key, element);
  }

  const jump = (key: string) => {
    if (!shown.some((row) => row.key === key)) {
      setQuery('');
      setStatus('all');
    }
    setTarget(key);
  };

  let body: VNode;
  if (editor.loadError) {
    body = (
      <p className="error" role="alert">
        {editor.loadError.message}{' '}
        <button type="button" className="link" onClick={api.reload}>
          Retry
        </button>
      </p>
    );
  } else if (files === null) {
    body = <p className="muted">Loading…</p>;
  } else {
    body = (
      <Grid
        locales={locales}
        rows={shown}
        all={rows}
        readOnly={editor.submitting}
        target={target}
        onJump={jump}
        onEdit={api.setDraft}
        onUndo={(locale, key) => api.revert(key, locale)}
        onPage={new Set(anchors.keys())}
        onShow={(key) => {
          const anchor = anchors.get(key);
          if (!anchor) return;
          anchor.scrollIntoView({ block: 'center' });
          api.select({ key, anchor });
        }}
      />
    );
  }

  return (
    <aside className="drawer" aria-label="Translations">
      <div className="row">
        <h2 className="title">Translations</h2>
        <span className="stats">
          {rows.length} keys · {complete} of {rows.length} fully translated (
          {percent}%) · {locales.length} languages
        </span>
        <span className="spacer" />
        {canUseAi ? (
          <button
            type="button"
            className="button"
            disabled={
              editor.translating || editor.submitting || translations === 0
            }
            onClick={() => setConfirming(true)}
          >
            <span aria-hidden="true">✦</span>
            {editor.translating ? 'Translating…' : 'Translate with AI'}
          </button>
        ) : null}
        <button
          type="button"
          className="close"
          aria-label="Close table"
          onClick={() => setTable(false)}
        >
          ×
        </button>
      </div>

      {confirming ? (
        <div
          className="confirm"
          role="dialog"
          aria-label="Translate missing with AI?"
        >
          <strong>Translate missing with AI?</strong>
          <p>
            Fills {translations} missing translations. They’re added as unsaved
            changes, so you can review them first.
          </p>
          <p className="muted">
            AI can make mistakes. Check every translation before you submit.
            Uses about {characterCount(requests).toLocaleString()} AI
            characters.
          </p>
          {skipped > 0 ? (
            <p className="muted">
              Keys with no text in any language: {skipped}. These are skipped,
              because AI needs at least one language to translate from.
            </p>
          ) : null}
          <div className="row">
            <span className="spacer" />
            <button
              type="button"
              className="button"
              onClick={() => setConfirming(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button primary"
              onClick={() => {
                setConfirming(false);
                api.translate(Object.keys(requests));
              }}
            >
              Translate
            </button>
          </div>
        </div>
      ) : null}
      {editor.translateError ? (
        <p className="error" role="alert">
          {editor.translateError.message}
        </p>
      ) : null}

      <div className="row">
        <input
          type="search"
          className="search"
          aria-label="Search keys and translations"
          placeholder="Search keys and translations"
          value={query}
          onInput={(event) => setQuery(event.currentTarget.value)}
        />
        <div className="segmented" role="radiogroup" aria-label="Filter rows">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={status === value}
              onClick={() => setStatus(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="spacer muted">
          {shown.length} of {rows.length} keys
        </span>
      </div>

      {body}

      {Object.keys(drafts).length > 0 ||
      editor.submitError ||
      editor.submitted ? (
        <SubmitRow />
      ) : null}
    </aside>
  );
}
