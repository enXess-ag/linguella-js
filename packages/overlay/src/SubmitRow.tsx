/** @jsxImportSource preact */
import type { VNode } from 'preact';
import { changeCount } from '@linguella/core/internal';
import { useOverlay } from './context';

/** The change count with Discard and Submit, then how the last submit went. */
export function SubmitRow(): VNode | null {
  const { runtime, snapshot } = useOverlay();
  const api = runtime.editor;
  const editor = snapshot.editor;
  if (!api || !editor) return null;
  const count = changeCount(editor.drafts);

  return (
    <>
      {count > 0 ? (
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
            <button
              type="button"
              className="button primary"
              disabled={editor.submitting || !editor.files}
              onClick={api.submit}
            >
              {editor.submitting ? 'Submitting…' : 'Submit'}
            </button>
          </span>
        </div>
      ) : (
        editor.submitted && <div className="muted">Submitted.</div>
      )}
      {editor.submitError ? (
        <div className="error" role="alert">
          {editor.submitError.message}
        </div>
      ) : null}
    </>
  );
}
