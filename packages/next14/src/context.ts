'use client';

import { createContext, useContext } from 'react';
import type { Linguella } from '@linguella/core';
import type { Snapshot } from '@linguella/core/internal';

export type LinguellaContextValue = {
  runtime: Linguella;
  /** Changes on every runtime change, so consumers re-render. */
  snapshot: Snapshot;
  /**
   * False during SSR and the hydration render. Inline editing waits for it,
   * so the first client render matches the server's plain one.
   */
  hydrated: boolean;
};

export const LinguellaContext = createContext<LinguellaContextValue | null>(
  null,
);

export function useLinguella(): LinguellaContextValue {
  const context = useContext(LinguellaContext);
  if (!context) {
    throw new Error(
      'useI18n() and <Message> must be used inside <LinguellaProvider>.',
    );
  }
  return context;
}
