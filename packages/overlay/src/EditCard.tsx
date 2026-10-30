/** @jsxImportSource preact */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
} from 'preact/hooks';
import type { VNode } from 'preact';
import { placeholders } from '@linguella/core/internal';
import type { EditorApi, EditorState } from '@linguella/core/internal';
import { useOverlay } from './context';
import { messagesOf } from './dom';

const GAP = 6;
const MARGIN = 8;

export function EditCard(): VNode | null {
  const { runtime, snapshot } = useOverlay();
  const card = useRef<HTMLElement>(null);
  const [, reposition] = useReducer((count: number) => count + 1, 0);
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
    if (!card.current || !selected) return;
    const target = selected.anchor.getBoundingClientRect();
    const { width, height } = card.current.getBoundingClientRect();
    const below = target.bottom + GAP;
    const top =
      below + height > window.innerHeight - MARGIN
        ? Math.max(MARGIN, target.top - GAP - height)
        : below;
    const left = Math.max(
      MARGIN,
      Math.min(target.left, window.innerWidth - MARGIN - width),
    );
    Object.assign(card.current.style, {
      top: `${top}px`,
      left: `${left}px`,
      visibility: 'visible',
    });
  });

  useEffect(() => {
    card.current
      ?.querySelector<HTMLTextAreaElement>('textarea:not(:disabled)')
      ?.focus();
  }, [selected?.key, editor?.files]);

  if (!runtime.editor || !editor || !selected) return null;

  const current = snapshot.locale;
  return (
    <section
      ref={card}
      className="editcard"
      aria-label={`Edit ${selected.key}`}
    >
      <EditForm
        api={runtime.editor}
        editor={editor}
        messageKey={selected.key}
        anchor={selected.anchor}
        locales={[
          current,
          ...runtime.config.locales.filter((locale) => locale !== current),
        ]}
      />
    </section>
  );
}

function EditForm({
  api,
  editor,
  messageKey,
  anchor,
  locales,
}: {
  api: EditorApi;
  editor: EditorState;
  messageKey: string;
  anchor: Element;
  locales: string[];
}) {
  const { runtime } = useOverlay();
  const id = useId();
  const shown = messagesOf(anchor, runtime).find(
    ([key]) => key === messageKey,
  )?.[1];
  const variables = Object.keys(placeholders(shown?.data));
  // The app's text with its variables left in, as a hint for missing translations.
  const template = (locale: string) =>
    shown && runtime.renderIn(shown.message, placeholders(shown.data), locale);

  return (
    <>
      <div className="row">
        <code className="key">{messageKey}</code>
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

      {locales.map((locale) => {
        const file = editor.files?.[locale];
        const saved = file?.[messageKey];
        const draft = editor.drafts[locale]?.[messageKey];
        const fieldId = `${id}-${locale}`;
        const plain = saved === undefined || typeof saved === 'string';
        const disabled = !editor.files || !file || !plain || editor.submitting;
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
                      onClick={() => api.revert(messageKey, locale)}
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
                api.setDraft(locale, messageKey, event.currentTarget.value)
              }
            />
            {problems.length > 0 ? (
              <div className="warning">{problems.join(', ')}</div>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
