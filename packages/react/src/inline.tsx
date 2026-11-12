import type { ReactNode } from 'react';
import type { AnyMessage, Linguella } from '@linguella/core';
import { isInlineRuntime } from '@linguella/core/internal';

import { useLinguella } from './context';
import type { MessageImplProps, MessageProps, Mode } from './types';

/** Tags the message for the overlay; plain text until hydrated, like the server's. */
function InspectedMessage<F extends AnyMessage>(
  props: MessageProps<F>,
): ReactNode;
function InspectedMessage({ message, data }: MessageImplProps): ReactNode {
  // The context's snapshot also changes with drafts and "show keys".
  const { runtime, hydrated } = useLinguella();
  if (!hydrated || !isInlineRuntime(runtime)) return message(data);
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
