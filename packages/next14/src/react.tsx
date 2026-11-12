'use client';

import {
  useEffect,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
  type ReactNode,
} from 'react';
import { mode } from '#linguella-mode';
import type { AnyMessage, Linguella, TranslateFn } from '@linguella/core';
import { plainT } from '@linguella/core/internal';

import { LinguellaContext, useLinguella } from './context';
import type { MessageImplProps, MessageProps } from './types';

const subscribeNever = () => () => {};

/** False while server rendering and hydrating, true afterwards. */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}

export function LinguellaProvider({
  linguella,
  children,
}: PropsWithChildren<{
  /** From `createLinguella()`, created once at module level in a client module. */
  linguella: Linguella;
}>): ReactNode {
  const snapshot = useSyncExternalStore(
    linguella.subscribe,
    linguella.getSnapshot,
    linguella.getSnapshot,
  );
  const hydrated = useHydrated();
  useEffect(() => mode.mount?.(linguella), [linguella]);

  const value = useMemo(
    () => ({ runtime: linguella, snapshot, hydrated }),
    [linguella, snapshot, hydrated],
  );

  return (
    <LinguellaContext.Provider value={value}>
      {children}
    </LinguellaContext.Provider>
  );
}

/**
 * Renders a message. Prefer it over `t()` for text on the page: with inline
 * editing, the overlay can then point at exactly this message.
 */
export function Message<F extends AnyMessage>(
  props: MessageProps<F>,
): ReactNode;
export function Message(props: MessageImplProps): ReactNode {
  // Subscribes to the context, so plain messages follow locale changes too.
  useLinguella();
  return <mode.Message {...props} />;
}

/** `t()` is for strings outside of markup, like `placeholder` or `title`. */
export function useI18n(): {
  t: TranslateFn;
  locale: string;
  locales: readonly string[];
  setLocale: (locale: string) => Promise<void>;
} {
  const { runtime, snapshot, hydrated } = useLinguella();

  return useMemo(
    () => ({
      // Inline `t()` shows drafts, which only the browser has.
      t: hydrated ? runtime.t : plainT,
      locale: snapshot.locale,
      locales: runtime.config.locales,
      setLocale: runtime.setLocale,
    }),
    [runtime, snapshot, hydrated],
  );
}
