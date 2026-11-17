/** @jsxImportSource preact */
import type { VNode } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';

const isMissing = (value: string | undefined) =>
  value === undefined || value === '';

function fitToContent(node: HTMLTextAreaElement) {
  node.style.height = 'auto';
  node.style.height = `${node.scrollHeight}px`;
}

// Module scope keeps the ref callback stable, so it only runs when the field mounts.
function focusEditor(node: HTMLTextAreaElement | null) {
  if (!node) return;
  fitToContent(node);
  node.focus();
  node.setSelectionRange(node.value.length, node.value.length);
}

/** Shows the text; a click opens a field. Enter saves, Shift+Enter adds a line, Escape cancels. */
export function Cell({
  value,
  label,
  readOnly,
  onCommit,
}: {
  value: string | undefined;
  label: string;
  readOnly: boolean;
  onCommit: (value: string) => void;
}): VNode {
  const [draft, setDraft] = useState<string | null>(null);
  // Skips the blur that removing the field can fire after Enter or Escape.
  const closing = useRef(false);
  const latest = useRef({ draft, onCommit });
  latest.current = { draft, onCommit };
  // Rows filtered away unmount; save the open edit rather than lose it.
  useEffect(
    () => () => {
      if (latest.current.draft !== null && !closing.current) {
        latest.current.onCommit(latest.current.draft);
      }
    },
    [],
  );

  if (draft === null) {
    return (
      <button
        ref={(node) => {
          if (node && closing.current) {
            closing.current = false;
            node.focus();
          }
        }}
        type="button"
        className="cell-button"
        aria-label={isMissing(value) ? `${label}: missing` : undefined}
        aria-disabled={readOnly || undefined}
        onClick={() => {
          if (!readOnly) setDraft(value ?? '');
        }}
      >
        {value}
      </button>
    );
  }

  const commit = () => {
    onCommit(draft);
    setDraft(null);
  };
  return (
    <textarea
      ref={focusEditor}
      className="cell-editor"
      aria-label={label}
      rows={1}
      value={draft}
      onInput={(event) => {
        fitToContent(event.currentTarget);
        setDraft(event.currentTarget.value);
      }}
      onBlur={() => {
        if (!closing.current) commit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault();
          closing.current = true;
          commit();
        } else if (event.key === 'Escape') {
          // Or the overlay would close the edit card or panel too.
          event.stopPropagation();
          closing.current = true;
          setDraft(null);
        }
      }}
    />
  );
}
