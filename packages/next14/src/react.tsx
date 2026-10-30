'use client';

import {
  useEffect,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
  type ReactNode,
} from 'react';
import { mode } from '#mode';
import type { AnyMessage, Linguella, TranslateFn } from '@linguella/core';
import type { MessageArgs, MessageData } from '@linguella/core/internal';

import { LinguellaContext, useLinguella } from './context';
import type { MessageImplProps, MessageProps } from './types';

function translate<F extends AnyMessage>(
  message: F,
  ...args: MessageArgs<MessageData<F>>
): string;
function translate(message: AnyMessage, ...args: unknown[]): string {
  return message(...args);
}

/** The message as the app was built with it, like the server renders it. */
const plainT: TranslateFn = translate;

const subscribeNever = () => () => {};

/**
 * False on the server and in the hydration render, true afterwards. React
 * uses the server snapshot while hydrating, then re-renders with the client's.
 */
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
