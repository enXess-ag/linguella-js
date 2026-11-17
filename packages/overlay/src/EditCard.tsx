/** @jsxImportSource preact */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
} from 'preact/hooks';
import type { VNode } from 'preact';
import { placeholders, translationRequests } from '@linguella/core/internal';
import { canTranslate, useOverlay } from './context';
import { messagesOf } from './dom';
import { placeNextTo } from './Popup';

export function EditCard(): VNode | null {
  const { runtime, snapshot } = useOverlay();
  const card = useRef<HTMLElement>(null);
  const [, reposition] = useReducer((count: number) => count + 1, 0);
  const id = useId();
  const api = runtime.editor;
  const editor = snapshot.editor;
  const selected = editor?.selected;

  useEffect(() => {
    if (!selected) return;
    const onChange = () => reposition(undefined);
    window.addEventListener('scroll', onChange, true);
    window.addEventListener('resize', onChange);
    return () => {
      window.removeEventListener('scroll', onChange, true);
      window.removeEventListener('resize', onChange);
    };
  }, [selected]);

  useLayoutEffect(() => {
    if (card.current && selected) placeNextTo(card.current, selected.anchor);
  });

  useEffect(() => {
    card.current
      ?.querySelector<HTMLTextAreaElement>('textarea:not(:disabled)')
      ?.focus();
  }, [selected?.key, editor?.files]);

  if (!api || !editor || !selected) return null;

  const { key, anchor } = selected;
  const current = snapshot.locale;
  const locales = [
    current,
    ...runtime.config.locales.filter((locale) => locale !== current),
  ];
  const shown = messagesOf(anchor, runtime).find(
    ([messageId]) => messageId === key,
  )?.[1];
  const variables = Object.keys(placeholders(shown?.data));
  // The app's text with its variables left in, as a hint for missing translations.
  const template = (locale: string) =>
    shown && runtime.renderIn(shown.message, placeholders(shown.data), locale);
  const translatable =
    canTranslate(snapshot) &&
    editor.files !== null &&
    Object.hasOwn(translationRequests(editor.files, editor.drafts, [key]), key);

  return (
    <section ref={card} className="editcard" aria-label={`Edit ${key}`}>
      <div className="row">
        <code className="key">{key}</code>
        <button
          type="button"
          className="close"
          aria-label="Close"
          onClick={() => api.select(null)}
        >
          ×
        </button>
      </div>
      {variables.length > 0 ? (
        <div className="muted variables">
          Variables:{' '}
          {variables.map((name) => (
            <code key={name}>{`{${name}}`}</code>
          ))}
        </div>
      ) : null}
      {translatable || editor.translating ? (
        <div className="row hint">
          <span className="muted">Empty languages</span>
          <button
            type="button"
            className="button"
            disabled={editor.translating || editor.submitting}
            onClick={() => api.translate([key])}
          >
            {editor.translating ? 'Translating…' : 'Translate with AI'}
          </button>
        </div>
      ) : null}
      {editor.translateError ? (
        <div className="error" role="alert">
          {editor.translateError.message}
        </div>
      ) : null}

      {locales.map((locale) => {
        const file = editor.files?.[locale];
        const saved = file?.[key];
        const draft = editor.drafts[locale]?.[key];
        const fieldId = `${id}-${locale}`;
        const plain = saved === undefined || typeof saved === 'string';
        // i18next keeps plurals and contexts as `key_one`, `key_male`, … and
        // never reads `key` itself, so an edit there would go nowhere.
        const variants =
          saved === undefined &&
          Object.keys(file ?? {}).some((name) => name.startsWith(`${key}_`));
        const disabled = !file || !plain || variants || editor.submitting;
        const value = draft ?? (typeof saved === 'string' ? saved : '');
        const used = runtime.variablesIn(value);
        const problems = value
          ? [
              ...variables
                .filter((name) => !used.has(name))
                .map((name) => `Missing {${name}}`),
              ...[...used]
                .filter((name) => !variables.includes(name))
                .map((name) => `Unknown {${name}}`),
            ]
          : [];

        let note = null;
        if (editor.loadError) note = 'Could not load';
        else if (!editor.files) note = 'Loading…';
        else if (!file) note = 'No file';
        else if (!plain) note = 'Not plain text';
        else if (variants) note = 'Has variants';
        else if (draft !== undefined && editor.machine[locale]?.[key] === draft)
          note = 'AI translation';
        else if (draft !== undefined) note = 'Edited';
        else if (saved === undefined) note = 'Missing';

        return (
          <div key={locale} className="field">
            <div className="row">
              <label htmlFor={fieldId} className="locale">
                {locale}
              </label>
              {note === null ? null : (
                <span className={draft === undefined ? 'muted' : 'edited'}>
                  {note}
                  {draft === undefined ? null : (
                    <button
                      type="button"
                      className="link"
                      disabled={editor.submitting}
                      onClick={() => api.revert(key, locale)}
                    >
                      Undo
                    </button>
                  )}
                </span>
              )}
            </div>
            <textarea
              id={fieldId}
              rows={3}
              disabled={disabled}
              placeholder={template(locale)}
              value={value}
              onInput={(event) =>
                api.setDraft(locale, key, event.currentTarget.value)
              }
            />
            {problems.length > 0 ? (
              <div className="warning">{problems.join(', ')}</div>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
