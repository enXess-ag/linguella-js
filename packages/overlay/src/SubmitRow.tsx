/** @jsxImportSource preact */
import type { VNode } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { changeCount } from '@linguella/core/internal';
import { useOverlay } from './context';

/** The change count with Discard and Submit, then how the last submit went. */
export function SubmitRow(): VNode | null {
  const { runtime, snapshot, filter, setFilter } = useOverlay();
  const drafts = snapshot.editor?.drafts;
  // Like the web app: Submit only shows once every edited key was seen in the Edited filter.
  const [reviewedKeys, setReviewedKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const editedKeys = new Set(
    Object.values(drafts ?? {}).flatMap((edits) => Object.keys(edits)),
  );
  useEffect(() => {
    if (filter === 'edited') setReviewedKeys(editedKeys);
    // `drafts` stands in for `editedKeys`, which is new every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, drafts]);
  const reviewed = [...editedKeys].every((key) => reviewedKeys.has(key));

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
            {reviewed ? (
              <button
                type="button"
                className="button primary"
                disabled={editor.submitting || !editor.files}
                onClick={api.submit}
              >
                {editor.submitting ? 'Submitting…' : 'Submit'}
              </button>
            ) : (
              <button
                type="button"
                className="button primary"
                onClick={() => setFilter('edited')}
              >
                Review
              </button>
            )}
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
