/** @jsxImportSource preact */
import type { TargetedPointerEvent, VNode } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { changeCount, readStored, writeStored } from '@linguella/core/internal';
import { useOverlay } from './context';
import { EditSection } from './EditSection';

const OPEN_STORAGE_KEY = 'linguella:panel-open';
const POSITION_STORAGE_KEY = 'linguella:panel-position';
const EDGE = 16;
const DRAG_THRESHOLD = 4;

// 0–1 of the free space, so corners stay corners on resize.
type Position = { x: number; y: number };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function isPosition(value: unknown): value is Position {
  return (
    typeof value === 'object' &&
    value !== null &&
    'x' in value &&
    typeof value.x === 'number' &&
    'y' in value &&
    typeof value.y === 'number'
  );
}

function readPosition(): Position {
  const { x, y } = readStored(
    'localStorage',
    POSITION_STORAGE_KEY,
    { x: 1, y: 1 },
    isPosition,
  );
  return { x: clamp01(x), y: clamp01(y) };
}

function useViewport() {
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));

  useEffect(() => {
    const onResize = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return viewport;
}

function useSize(element: HTMLElement | null) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: element.offsetWidth, height: element.offsetHeight }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  return size;
}

type Drag = {
  pointerX: number;
  pointerY: number;
  left: number;
  top: number;
  moved: boolean;
};

type PillEvent = TargetedPointerEvent<HTMLButtonElement>;

export function Panel(): VNode {
  const { runtime, snapshot, root, popups, setPopups, table } = useOverlay();
  const { showKeys, locale, session, editor } = snapshot;
  const [open, setOpen] = useState(() =>
    readStored('localStorage', OPEN_STORAGE_KEY, false),
  );
  const [position, setPosition] = useState(readPosition);
  const [pill, setPill] = useState<HTMLButtonElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<Drag | null>(null);
  const viewport = useViewport();
  const pillSize = useSize(pill);
  const cardId = useId();
  const showKeysId = useId();
  const popupsId = useId();
  const languageId = useId();

  const freeWidth = Math.max(1, viewport.width - pillSize.width - 2 * EDGE);
  const freeHeight = Math.max(1, viewport.height - pillSize.height - 2 * EDGE);
  const left = EDGE + position.x * freeWidth;
  const top = EDGE + position.y * freeHeight;
  const placement = [
    position.y > 0.5 ? 'above' : 'below',
    position.x > 0.5 ? 'end' : 'start',
  ].join(' ');

  useEffect(() => writeStored('localStorage', OPEN_STORAGE_KEY, open), [open]);
  // The table covers the panel's usual corner and has its own Submit.
  useEffect(() => {
    if (table) setOpen(false);
  }, [table]);

  const onPointerDown = (event: PillEvent) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      left,
      top,
      moved: false,
    };
  };

  const onPointerMove = (event: PillEvent) => {
    const current = drag.current;
    if (!current) return;
    const dx = event.clientX - current.pointerX;
    const dy = event.clientY - current.pointerY;
    if (!current.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    current.moved = true;
    setDragging(true);
    setPosition({
      x: clamp01((current.left + dx - EDGE) / freeWidth),
      y: clamp01((current.top + dy - EDGE) / freeHeight),
    });
  };

  const onPointerEnd = (event: PillEvent) => {
    if (drag.current?.moved === true) {
      writeStored('localStorage', POSITION_STORAGE_KEY, position);
    } else if (drag.current && event.type === 'pointerup') setOpen(!open);
    drag.current = null;
    setDragging(false);
  };

  const selected = editor?.selected;
  const select = runtime.editor?.select;

  // The edit card closes first, then the panel.
  useEffect(() => {
    const onKeyDown = (event: Event) => {
      if (!(event instanceof KeyboardEvent) || event.key !== 'Escape') return;
      if (selected) {
        select?.(null);
      } else if (open) {
        setOpen(false);
        pill?.focus();
      }
    };
    root.addEventListener('keydown', onKeyDown);
    return () => root.removeEventListener('keydown', onKeyDown);
  }, [open, root, pill, selected, select]);

  const count = editor ? changeCount(editor.drafts) : 0;

  return (
    <div className="root" style={{ left: `${left}px`, top: `${top}px` }}>
      {open ? (
        <section
          id={cardId}
          className={`card ${placement}`}
          aria-label="Linguella"
        >
          <div className="section row">
            <span id={showKeysId}>Show keys</span>
            <button
              type="button"
              role="switch"
              className="switch"
              aria-checked={showKeys}
              aria-labelledby={showKeysId}
              onClick={() => runtime.setShowKeys(!showKeys)}
            />
          </div>

          <div className="section row">
            <span id={popupsId}>Show popups</span>
            <button
              type="button"
              role="switch"
              className="switch"
              aria-checked={popups}
              aria-labelledby={popupsId}
              onClick={() => setPopups(!popups)}
            />
          </div>

          <div className="section row">
            <span id={languageId}>Language</span>
            <select
              className="select"
              aria-labelledby={languageId}
              value={locale}
              onChange={(e) => void runtime.setLocale(e.currentTarget.value)}
              disabled={showKeys}
            >
              {runtime.config.locales.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {session?.session ? <EditSection /> : null}

          {runtime.session && session ? (
            <div className="section">
              {session.session ? (
                <div className="row">
                  <div>
                    <div>Signed in</div>
                    <div className="muted">{session.session.name}</div>
                  </div>
                  <button
                    type="button"
                    className="button"
                    onClick={runtime.session.logout}
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="row">
                  <span className="muted">Not signed in</span>
                  <button
                    type="button"
                    className="button"
                    disabled={session.pending}
                    onClick={runtime.session.login}
                  >
                    {session.pending ? 'Waiting…' : 'Sign in'}
                  </button>
                </div>
              )}
              {session.error ? (
                <div className="error" role="alert">
                  {session.error.message}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      <button
        ref={setPill}
        type="button"
        className={dragging ? 'pill dragging' : 'pill'}
        aria-expanded={open}
        aria-controls={open ? cardId : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        // Keyboard only; pointers toggle on release.
        onClick={(event) => {
          if (event.detail === 0) setOpen(!open);
        }}
      >
        <span
          className={session?.session ? 'dot on' : 'dot'}
          aria-hidden="true"
        />
        Linguella
        {count ? <span className="count">{count}</span> : null}
      </button>
    </div>
  );
}
