/** @jsxImportSource preact */
import type { VNode } from 'preact';
import { useId } from 'preact/hooks';
import { ALT_CLICK, useOverlay } from './context';
import { changeCount } from '@linguella/core/internal';

export function EditSection(): VNode | null {
  const { runtime, snapshot, setTable, setFilter } = useOverlay();
  const switchId = useId();
  const api = runtime.editor;
  const editor = snapshot.editor;
  if (!api || !editor) return null;

  const count = changeCount(editor.drafts);

  return (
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
      <div className="row hint">
        <span>
          {count > 0
            ? `${count} ${count === 1 ? 'change' : 'changes'}`
            : 'All translations'}
        </span>
        <button
          type="button"
          className={count > 0 ? 'button primary' : 'button'}
          onClick={() => {
            // Like the web app: reviewing is the table's Edited filter.
            setFilter(count > 0 ? 'edited' : 'all');
            setTable(true);
          }}
        >
          {count > 0 ? 'Review' : 'Open table'}
        </button>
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
  );
}
