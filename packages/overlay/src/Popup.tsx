/** @jsxImportSource preact */
import type { ComponentChildren, VNode } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

const GAP = 6;
const VIEWPORT_MARGIN = 8;

/** Puts `card` below `anchor`, or above it when there's no room, inside the viewport. */
export function placeNextTo(card: HTMLElement, anchor: Element): void {
  const target = anchor.getBoundingClientRect();
  const { width, height } = card.getBoundingClientRect();
  const below = target.bottom + GAP;
  const top =
    below + height > window.innerHeight - VIEWPORT_MARGIN
      ? Math.max(VIEWPORT_MARGIN, target.top - GAP - height)
      : below;
  const left = Math.max(
    VIEWPORT_MARGIN,
    Math.min(target.left, window.innerWidth - VIEWPORT_MARGIN - width),
  );
  Object.assign(card.style, {
    top: `${top}px`,
    left: `${left}px`,
    visibility: 'visible',
  });
}

/** Positioned next to `anchor`. */
export function FloatingCard({
  anchor,
  children,
}: {
  anchor: Element;
  children: ComponentChildren;
}): VNode {
  const card = useRef<HTMLDivElement>(null);

  // Measured before paint, so the card never shows at the wrong spot. Runs on
  // every render: the content can change size while it's open.
  useLayoutEffect(() => {
    if (card.current) placeNextTo(card.current, anchor);
  });

  return (
    <div ref={card} className="popup">
      {children}
    </div>
  );
}

export function KeyInfo({
  messageKey,
  original,
}: {
  messageKey: string;
  /** Set when the text is edited. */
  original?: string | undefined;
}): VNode {
  return (
    <>
      <div className="heading">Key</div>
      <div className="key">{messageKey}</div>
      {original === undefined ? null : (
        <>
          <div className="heading edited">Edited, was</div>
          <div>{original}</div>
        </>
      )}
    </>
  );
}

export function TranslationsInfo({
  translations,
}: {
  translations: Array<[locale: string, value: string]>;
}): VNode {
  return (
    <>
      <div className="heading">Translations</div>
      <div className="translations">
        {translations.map(([locale, value]) => [
          <span key={`${locale}-locale`} className="locale">
            {locale}
          </span>,
          <span key={`${locale}-value`}>{value}</span>,
        ])}
      </div>
    </>
  );
}
