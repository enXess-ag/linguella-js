import type { ReactNode } from 'react';
import type { AnyMessage, Linguella } from '@linguella/core';
import { isInlineRuntime } from '@linguella/core/internal';

import { useLinguella } from './context';
import type { MessageImplProps, MessageProps, Mode } from './types';

/** Tags the message so the overlay can find, preview and edit it. */
function InspectedMessage<F extends AnyMessage>(
  props: MessageProps<F>,
): ReactNode;
function InspectedMessage({ message, data }: MessageImplProps): ReactNode {
  // Drafts and "show keys" change the text without changing the locale; the
  // context's snapshot changes with them, which re-renders this.
  const { runtime } = useLinguella();
  if (!isInlineRuntime(runtime)) return message(data);
  const { text, edited } = runtime.textOf(message, data);

  return (
    <span
      data-linguella-message=""
      data-linguella-edited={edited ? '' : undefined}
      ref={(element) =>
        element ? runtime.track(element, { message, data }) : undefined
      }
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
