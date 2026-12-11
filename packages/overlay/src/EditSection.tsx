/** @jsxImportSource preact */
import type { VNode } from 'preact';
import { useEffect, useId, useState } from 'preact/hooks';
import { changeCount } from '@linguella/core/internal';
import { ALT_CLICK, canPush, useOverlay } from './context';

export function EditSection(): VNode | null {
  const { runtime, snapshot } = useOverlay();
  const switchId = useId();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (!menu) return;
    const onPointerDown = (event: PointerEvent) => {
      const inside = event
        .composedPath()
        .some(
          (node) => node instanceof Element && node.classList.contains('split'),
        );
      if (!inside) setMenu(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menu]);

  const api = runtime.editor;
  const editor = snapshot.editor;
  if (!api || !editor) return null;

  // The first text on the page showing this key, if any.
  const anchorOf = (key: string) => {
    for (const [element, { message }] of runtime.rendered) {
      if (element.isConnected && runtime.config.resolveId(message) === key) {
        return element;
      }
    }
    return null;
  };

  const changes = new Map<string, Array<[locale: string, value: string]>>();
  for (const [locale, edits] of Object.entries(editor.drafts)) {
    for (const [key, value] of Object.entries(edits)) {
      changes.set(key, [...(changes.get(key) ?? []), [locale, value]]);
    }
  }
  const count = changeCount(editor.drafts);
  // Locales of the user's drafts saved at Linguella but not pushed yet.
  const pending = [
    ...new Set(editor.pending.flatMap(({ locales }) => locales)),
  ];

  return (
    <>
      <div className="section">
        <div className="row">
          <span id={switchId}>Edit texts</span>
          <button
            type="button"
            role="switch"
            className="switch"
            aria-checked={editor.editing}
            aria-labelledby={switchId}
            onClick={() => api.setEditing(!editor.editing)}
          />
        </div>
        <div className="muted hint">
          {editor.editing
            ? 'Click a text to edit it.'
            : `Or ${ALT_CLICK} any text.`}
        </div>
        {editor.loadError ? (
          <div className="error" role="alert">
            {editor.loadError.message}{' '}
            <button type="button" className="link" onClick={api.reload}>
              Retry
            </button>
          </div>
        ) : null}
      </div>

      {changes.size > 0 ||
      pending.length > 0 ||
      editor.submitError ||
      editor.submitted ? (
        <div className="section">
          {pending.length > 0 ? (
            <div className="row">
              <span className="muted">
                Saved, not pushed yet ({pending.join(', ')}).
              </span>
              {changes.size === 0 && canPush(snapshot) ? (
                <button
                  type="button"
                  className="button primary"
                  disabled={editor.submitting || !editor.files}
                  onClick={() => api.submit(true)}
                >
                  {editor.submitting ? 'Pushing…' : 'Push'}
                </button>
              ) : null}
            </div>
          ) : null}
          {changes.size > 0 ? (
            <>
              <ul className="changes">
                {[...changes].map(([key, edits]) => {
                  const anchor = anchorOf(key);
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        className="change"
                        disabled={!anchor}
                        title={anchor ? undefined : 'Not on this page'}
                        onClick={() => {
                          if (anchor) api.select({ key, anchor });
                        }}
                      >
                        <code className="key">{key}</code>
                        {edits.map(([locale, value]) => (
                          <span key={locale} className="change-value">
                            <span className="locale">{locale}</span> {value}
                          </span>
                        ))}
                      </button>
                      <button
                        type="button"
                        className="link"
                        disabled={editor.submitting}
                        onClick={() => api.revert(key)}
                      >
                        Undo
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="row">
                <span>
                  {count} {count === 1 ? 'change' : 'changes'}
                </span>
                <span className="actions">
                  <button
                    type="button"
                    className="button"
                    disabled={editor.submitting}
                    onClick={api.discard}
                  >
                    Discard
                  </button>
                  <span
                    className="split"
                    onKeyDown={(event) => {
                      if (event.key !== 'Escape' || !menu) return;
                      event.stopPropagation();
                      setMenu(false);
                    }}
                  >
                    <button
                      type="button"
                      className="button primary"
                      disabled={editor.submitting || !editor.files}
                      onClick={() => api.submit(false)}
                    >
                      {editor.submitting ? 'Saving…' : 'Save'}
                    </button>
                    {canPush(snapshot) ? (
                      <button
                        type="button"
                        className="button primary"
                        aria-label="More save options"
                        aria-haspopup="menu"
                        aria-expanded={menu}
                        disabled={editor.submitting || !editor.files}
                        onClick={() => setMenu(!menu)}
                      >
                        <span aria-hidden="true">▾</span>
                      </button>
                    ) : null}
                    {menu ? (
                      <div className="menu" role="menu">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenu(false);
                            api.submit(true);
                          }}
                        >
                          Save and push
                        </button>
                      </div>
                    ) : null}
                  </span>
                </span>
              </div>
            </>
          ) : (
            editor.submitted && <div className="muted">Saved.</div>
          )}
          {editor.submitError ? (
            <div className="error" role="alert">
              {editor.submitError.message}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
