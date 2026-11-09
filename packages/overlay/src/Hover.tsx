/** @jsxImportSource preact */
import type { VNode } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { MessageEntry } from '@linguella/core/internal';
import { ALT_CLICK, useOverlay } from './context';
import { elementAt, HOST_ATTRIBUTE, messagesOf } from './dom';
import { FloatingCard } from './Popup';

// Captured before the app sees it, so picking a link or button doesn't trigger it.
export function ClickToEdit(): null {
  const { runtime, snapshot } = useOverlay();
  const editor = snapshot.editor;
  const editing = editor?.editing;
  const selected = editor?.selected;

  useEffect(() => {
    const select = runtime.editor?.select;
    if (!select) return;
    const onClick = (event: MouseEvent) => {
      const { target } = event;
      if (
        target instanceof Element &&
        target.closest(`[${HOST_ATTRIBUTE}]`) !== null
      ) {
        return;
      }
      const element = elementAt(event.clientX, event.clientY);
      const [entry] = element ? messagesOf(element, runtime) : [];
      if (element && entry && (editing === true || event.altKey)) {
        event.preventDefault();
        event.stopPropagation();
        select({ key: entry[0], anchor: element });
      } else if (selected) {
        select(null);
      }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [runtime, editing, selected]);

  return null;
}

export function Hover(): VNode | null {
  const { runtime, snapshot, popups } = useOverlay();
  const [hovered, setHovered] = useState<Element | null>(null);
  const [altKey, setAltKey] = useState(false);
  const editor = snapshot.editor;
  const signedIn = Boolean(snapshot.session?.session);

  // Pointermove, not pointerover: under an overlay the target never changes.
  useEffect(() => {
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setAltKey(event.altKey);
        setHovered(elementAt(event.clientX, event.clientY));
      });
    };
    const onOut = (event: PointerEvent) => {
      if (event.relatedTarget) return;
      cancelAnimationFrame(frame);
      setHovered(null);
    };
    // So the outline shows on keypress, without moving the pointer first.
    const onKey = (event: KeyboardEvent) => setAltKey(event.altKey);
    const onBlur = () => setAltKey(false);

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerout', onOut);
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKey);
    window.addEventListener('blur', onBlur);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  if (!hovered || hovered === editor?.selected?.anchor) return null;

  const entries = messagesOf(hovered, runtime);
  if (entries.length === 0) return null;

  const clickEdits = signedIn && (editor?.editing === true || altKey);
  let hint = null;
  if (clickEdits) hint = 'Click to edit';
  else if (signedIn) hint = `${ALT_CLICK} to edit`;

  return (
    <>
      {clickEdits ? <Outline element={hovered} /> : null}
      {popups ? (
        <FloatingCard anchor={hovered}>
          {entries.map(([id, entry]) => (
            <div key={id} className="entry">
              <MessageInfo id={id} {...entry} />
            </div>
          ))}
          {hint === null ? null : <div className="hint">{hint}</div>}
        </FloatingCard>
      ) : null}
    </>
  );
}

function Outline({ element }: { element: Element }) {
  const { top, left, width, height } = element.getBoundingClientRect();
  return (
    <div
      className="outline"
      // Preact doesn't add `px` to numbers.
      style={{
        top: `${top - 3}px`,
        left: `${left - 3}px`,
        width: `${width + 6}px`,
        height: `${height + 6}px`,
      }}
    />
  );
}

function MessageInfo({ id, message, data }: MessageEntry & { id: string }) {
  const { runtime, snapshot } = useOverlay();
  if (!snapshot.showKeys) {
    return (
      <>
        <div className="heading">Key</div>
        <div className="key">{id}</div>
        {runtime.textOf(message, data).edited ? (
          <>
            <div className="heading edited">Edited, was</div>
            <div>{message(data)}</div>
          </>
        ) : null}
      </>
    );
  }

  return (
    <>
      <div className="heading">Translations</div>
      <div className="translations">
        {runtime.config.locales.map((locale) => {
          const text = runtime.renderIn(message, data, locale);
          return text === undefined
            ? null
            : [
                <span key={`${locale}-locale`} className="locale">
                  {locale}
                </span>,
                <span key={`${locale}-value`}>{text}</span>,
              ];
        })}
      </div>
    </>
  );
}
