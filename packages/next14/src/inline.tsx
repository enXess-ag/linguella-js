'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { AnyMessage, Linguella } from '@linguella/core';
import { isInlineRuntime } from '@linguella/core/internal';

import { useLinguella } from './context';
import type { MessageImplProps, MessageProps, Mode } from './types';

const NOOP = () => {};

/**
 * Tags the message so the overlay can find, preview and edit it. Renders
 * plain text until hydrated: the server only has the plain runtime, and
 * drafts live in the browser's sessionStorage.
 */
function InspectedMessage<F extends AnyMessage>(
  props: MessageProps<F>,
): ReactNode;
function InspectedMessage({ message, data }: MessageImplProps): ReactNode {
  // The context's snapshot changes with drafts and "show keys", which
  // re-renders this.
  const { runtime, hydrated } = useLinguella();
  const span = useRef<HTMLSpanElement>(null);
  const inline = hydrated && isInlineRuntime(runtime) ? runtime : null;

  // React 18 has no ref cleanup, so tracking runs in an effect.
  useEffect(() => {
    const element = span.current;
    return inline && element ? inline.track(element, { message, data }) : NOOP;
  }, [inline, message, data]);

  if (!inline) return message(data);
  const { text, edited } = inline.textOf(message, data);
  return (
    <span
      ref={span}
      data-linguella-message=""
      data-linguella-edited={edited ? '' : undefined}
    >
      {text}
    </span>
  );
}

/** Loads and mounts the overlay. The cleanup also cancels a pending load. */
function mount(runtime: Linguella): () => void {
  if (!isInlineRuntime(runtime)) return () => {};
  let dispose: (() => void) | undefined;
  let cancelled = false;
  void (async () => {
    const { mountOverlay } = await import('@linguella/overlay');
    if (!cancelled) dispose = mountOverlay(runtime);
  })();
  return () => {
    cancelled = true;
    dispose?.();
  };
}

export const mode: Mode = { Message: InspectedMessage, mount };
