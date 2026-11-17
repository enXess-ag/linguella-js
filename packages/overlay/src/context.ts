import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { InlineRuntime, InlineSnapshot } from '@linguella/core/internal';

interface OverlayContextValue {
  runtime: InlineRuntime;
  /** Read once at the top and passed down, so the whole overlay renders from one state. */
  snapshot: InlineSnapshot;
  root: ShadowRoot;
  /** Whether hovering a message shows its key or translations. */
  popups: boolean;
  setPopups: (popups: boolean) => void;
  /** Whether the translation table is open. */
  table: boolean;
  setTable: (table: boolean) => void;
  /** Which rows the table shows. */
  filter: Filter;
  setFilter: (filter: Filter) => void;
}

export type Filter = 'all' | 'missing' | 'duplicates' | 'edited';

export const OverlayContext = createContext<OverlayContextValue | null>(null);

export function useOverlay(): OverlayContextValue {
  const overlay = useContext(OverlayContext);
  if (!overlay) throw new Error('Only rendered inside the Linguella overlay');
  return overlay;
}

export const ALT_CLICK = /Mac|iPhone|iPad/u.test(navigator.platform)
  ? '⌥-click'
  : 'Alt+click';

/** Whether the signed-in user may use AI translations. */
export const canTranslate = (snapshot: InlineSnapshot): boolean =>
  snapshot.session?.session?.scope
    .split(' ')
    .includes('translations:write:machine') ?? false;
