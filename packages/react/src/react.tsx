import {
  useEffect,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
  type ReactNode,
} from 'react';
import { mode } from '#linguella-mode';
import type { AnyMessage, Linguella, TranslateFn } from '@linguella/core';

import { LinguellaContext, useLinguella } from './context';
import type { MessageImplProps, MessageProps } from './types';

export function LinguellaProvider({
  linguella,
  children,
}: PropsWithChildren<{
  /** From `createLinguella()`, created once at module level. */
  linguella: Linguella;
}>): ReactNode {
  const snapshot = useSyncExternalStore(
    linguella.subscribe,
    linguella.getSnapshot,
    linguella.getSnapshot,
  );

  useEffect(() => mode.mount?.(linguella), [linguella]);

  const value = useMemo(
    () => ({ runtime: linguella, snapshot }),
    [linguella, snapshot],
  );

  return <LinguellaContext value={value}>{children}</LinguellaContext>;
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
  const { runtime, snapshot } = useLinguella();

  return useMemo(
    () => ({
      t: runtime.t,
      locale: snapshot.locale,
      locales: runtime.config.locales,
      setLocale: runtime.setLocale,
    }),
    [runtime, snapshot],
  );
}
