/** @jsxImportSource preact */
import type { VNode } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Cell } from './Cell';

/** One key with its text in every locale, as the table shows it. */
export interface Row {
  key: string;
  values: Record<string, unknown>;
  edited: ReadonlySet<string>;
  /** Edited locales whose text came from AI and hasn't been changed since. */
  ai: ReadonlySet<string>;
  /** Locale → the other keys with the same saved text. */
  duplicates: Readonly<Record<string, readonly string[]>>;
}

export const isMissing = (value: unknown): boolean =>
  value === undefined || value === '';

const AI_LABEL = 'Translated by AI, not reviewed';

const classes = (...names: Array<string | false | null>) =>
  names.filter(Boolean).join(' ') || undefined;

interface GridProps {
  locales: string[];
  /** The rows to show, filtered and in order. */
  rows: Row[];
  /** Every row, for the counts in the header. */
  all: Row[];
  readOnly: boolean;
  /** The key jumped to; its row is scrolled to and highlighted. */
  target: string | null;
  onJump: (key: string) => void;
  onEdit: (locale: string, key: string, value: string) => void;
  onUndo: (locale: string, key: string) => void;
  /** Keys with a text on this page. */
  onPage: ReadonlySet<string>;
  /** Opens the edit card next to the key's text on the page. */
  onShow: (key: string) => void;
}

export function Grid({
  locales,
  rows,
  all,
  readOnly,
  target,
  onJump,
  onEdit,
  onUndo,
  onPage,
  onShow,
}: GridProps): VNode {
  const scroller = useRef<HTMLDivElement>(null);
  // `locale\nkey` of the duplicates popover that is open.
  const [open, setOpen] = useState<string | null>(null);

  // Any press outside the popover and the markers closes it.
  useEffect(() => {
    if (open === null) return;
    const onPointerDown = (event: PointerEvent) => {
      const inside = event
        .composedPath()
        .some(
          (node) =>
            node instanceof Element &&
            (node.classList.contains('popover') ||
              node.classList.contains('badge')),
        );
      if (!inside) setOpen(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (target === null) return;
    scroller.current
      ?.querySelector(`[data-key="${CSS.escape(target)}"]`)
      ?.scrollIntoView({ block: 'center' });
  }, [target]);

  return (
    <div ref={scroller} className="scroller">
      <table
        className="grid"
        aria-label="Translations"
        style={{ minWidth: `calc(16rem + ${locales.length} * 14rem)` }}
      >
        <colgroup>
          <col style={{ width: '16rem' }} />
          {locales.map((locale) => (
            <col key={locale} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th scope="col" className="key">
              Key
            </th>
            {locales.map((locale) => {
              const missing = all.filter((row) =>
                isMissing(row.values[locale]),
              ).length;
              const duplicated = all.filter(
                (row) => (row.duplicates[locale]?.length ?? 0) > 0,
              ).length;
              return (
                <th key={locale} scope="col">
                  <div className="head">
                    {locale}
                    {missing > 0 ? (
                      <span className="chip danger">{missing} missing</span>
                    ) : null}
                    {duplicated > 0 ? (
                      <span className="chip accent">
                        {duplicated} duplicates
                      </span>
                    ) : null}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const missing = locales.filter((locale) =>
              isMissing(row.values[locale]),
            ).length;
            let tint: string | null = null;
            if (missing === locales.length) tint = 'empty-row';
            else if (missing > 0) tint = 'partial';
            const highlight = row.key === target && 'target';
            return (
              <tr key={row.key} data-key={row.key}>
                <th scope="row" className={classes('key', tint, highlight)}>
                  {onPage.has(row.key) ? (
                    <button
                      type="button"
                      className="show"
                      title="Show on page"
                      onClick={() => onShow(row.key)}
                    >
                      {row.key}
                    </button>
                  ) : (
                    row.key
                  )}
                </th>
                {locales.map((locale) => {
                  const value = row.values[locale];
                  const editable =
                    value === undefined || typeof value === 'string';
                  const others = row.duplicates[locale] ?? [];
                  const ai = row.ai.has(locale);
                  const edited = row.edited.has(locale);
                  const id = `${locale}\n${row.key}`;
                  return (
                    <td
                      key={locale}
                      className={classes(
                        tint,
                        highlight,
                        editable && 'editable',
                        (others.length > 0 || edited) && 'marked',
                        ai && 'two',
                        isMissing(value) && 'missing',
                        edited && 'changed',
                      )}
                    >
                      {editable ? (
                        <Cell
                          value={value}
                          label={`${row.key} (${locale})`}
                          readOnly={readOnly}
                          onCommit={(next) => onEdit(locale, row.key, next)}
                        />
                      ) : (
                        <span className="variant">
                          <span className="chip accent">Variants</span>
                          <code>{JSON.stringify(value)}</code>
                        </span>
                      )}
                      {edited || others.length > 0 ? (
                        <span className="badges">
                          {ai ? (
                            <span
                              className="chip accent badge"
                              title={AI_LABEL}
                            >
                              <span aria-hidden="true">✦ AI</span>
                              <span className="sr-only">{AI_LABEL}</span>
                            </span>
                          ) : null}
                          {edited ? (
                            <button
                              type="button"
                              className="chip badge undo"
                              title="Undo"
                              aria-label={`Undo ${row.key} (${locale})`}
                              disabled={readOnly}
                              onClick={() => onUndo(locale, row.key)}
                            >
                              <span aria-hidden="true">↺</span>
                            </button>
                          ) : null}
                          {others.length > 0 ? (
                            <button
                              type="button"
                              className="chip accent badge"
                              aria-label={`Same text as ${others.length} other keys`}
                              aria-expanded={open === id}
                              onClick={() => setOpen(open === id ? null : id)}
                            >
                              <span aria-hidden="true">⧉ {others.length}</span>
                            </button>
                          ) : null}
                        </span>
                      ) : null}
                      {open === id ? (
                        <div
                          className="popover"
                          role="dialog"
                          aria-label={`Same text in ${locale}`}
                          onKeyDown={(event) => {
                            if (event.key !== 'Escape') return;
                            event.stopPropagation();
                            setOpen(null);
                          }}
                        >
                          <p className="muted">Same text in {locale}</p>
                          <p>{String(value)}</p>
                          <ul>
                            {others.map((other) => (
                              <li key={other}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpen(null);
                                    onJump(other);
                                  }}
                                >
                                  {other}
                                  <span aria-hidden="true">→</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            );
          })}
          {rows.length === 0 ? (
            <tr>
              <td colSpan={locales.length + 1} className="no-results">
                No keys match your search or filter.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
