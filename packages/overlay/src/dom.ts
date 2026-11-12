import type { InlineRuntime, MessageEntry } from '@linguella/core/internal';

export const HOST_ATTRIBUTE = 'data-linguella-overlay';

// Only the hovered control itself, never a wrapper: a `<nav aria-label>` would
// otherwise pop up over everything inside it.
const CONTROLS =
  'input, textarea, select, button, a, [role="button"], [role="tab"], [title]';
const TEXT_ATTRIBUTES = ['placeholder', 'aria-label', 'title'];

const TRANSPARENT = /^(transparent|rgba\(.*,\s*0\))$/u;

// Pseudo-elements count: a stretched link covers its card with an empty `::after`.
function isSeeThrough(element: Element) {
  return [null, '::before', '::after'].every((pseudo) => {
    const style = getComputedStyle(element, pseudo);
    return (
      style.backgroundImage === 'none' &&
      TRANSPARENT.test(style.backgroundColor)
    );
  });
}

// The topmost tagged message under the pointer, looking through transparent
// layers like a stretched link, but not through anything that paints.
function findMessage(stack: Element[]) {
  for (const element of stack) {
    if (element.hasAttribute(HOST_ATTRIBUTE)) return null;
    const message = element.closest('[data-linguella-message]');
    if (message) return message;
    if (!isSeeThrough(element)) return null;
  }
  return null;
}

export function elementAt(x: number, y: number): Element | null {
  const stack = document.elementsFromPoint(x, y);
  if (stack[0]?.hasAttribute(HOST_ATTRIBUTE) === true) return null;
  return findMessage(stack) ?? stack[0]?.closest(CONTROLS) ?? null;
}

// A tagged message, or the ids whose `t()` text a control's attributes hold.
// Messages without an id (functions not taken from `m`) can't be edited.
export function messagesOf(
  element: Element,
  runtime: InlineRuntime,
): Array<readonly [id: string, entry: MessageEntry]> {
  const byId = new Map<string, MessageEntry>();
  const entry = runtime.rendered.get(element);
  if (entry) byId.set(runtime.config.resolveId(entry.message), entry);
  else {
    for (const attribute of TEXT_ATTRIBUTES) {
      const text = element.getAttribute(attribute);
      if (text === null || text === '') continue;
      for (const [id, found] of runtime.entriesForText(text)) {
        byId.set(id, found);
      }
    }
  }
  byId.delete('');
  return [...byId];
}
