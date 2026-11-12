import { createContext, use } from 'react';
import type { Linguella } from '@linguella/core';
import type { Snapshot } from '@linguella/core/internal';

export type LinguellaContextValue = {
  runtime: Linguella;
  /** Changes on every runtime change, so consumers re-render. */
  snapshot: Snapshot;
  /**
   * False during server rendering and hydration. Inline editing waits for it,
   * so the first browser render matches the server's plain one.
   */
  hydrated: boolean;
};

export const LinguellaContext = createContext<LinguellaContextValue | null>(
  null,
);

export function useLinguella(): LinguellaContextValue {
  const context = use(LinguellaContext);
  if (!context) {
    throw new Error(
      'useI18n() and <Message> must be used inside <LinguellaProvider>.',
    );
  }
  return context;
}
