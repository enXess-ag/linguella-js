import type { ReactNode } from 'react';
import type { Linguella } from '@linguella/core';
import type {
  AnyMessage,
  MessageData,
  MessageDataProp,
} from '@linguella/core/internal';

export type MessageProps<F extends AnyMessage> = {
  message: F;
} & MessageDataProp<MessageData<F>>;

export type MessageComponent = <F extends AnyMessage>(
  props: MessageProps<F>,
) => ReactNode;

export type MessageImplProps = { message: AnyMessage; data?: unknown };

/** What `#linguella-mode` provides: the plain build or the inline editing one. */
export interface Mode {
  Message: MessageComponent;
  /** Mounts the overlay; returns the cleanup. */
  mount: ((linguella: Linguella) => () => void) | undefined;
}
