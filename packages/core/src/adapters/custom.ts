import type { Adapter, LinguellaConfig } from '../types';
import {
  createMessages,
  resolveId,
  uncheckedArgs,
  type MessageId,
  type Messages,
  type MessageSchema,
} from './messages';

export type {
  MessageId,
  Messages,
  MessageSchema,
  WeakMessageData,
  WeakMessageSchema,
} from './messages';

export interface CustomAdapterOptions<S extends MessageSchema> extends Pick<
  LinguellaConfig,
  | 'locales'
  | 'getLocale'
  | 'setLocale'
  | 'subscribeLocale'
  | 'formatDraft'
  | 'variablesIn'
> {
  translate: (id: MessageId<S>, data: S[MessageId<S>]) => string;
  /** Like `translate`, in any locale. Lets inline editing show every translation. */
  translateIn?:
    | ((id: MessageId<S>, data: S[MessageId<S>], locale: string) => string)
    | undefined;
}

/**
 * Connects any string-keyed `t(id, data)`. `m.cart_items` becomes a function
 * that calls `translate('cart_items', data)`.
 */
export function custom<S extends MessageSchema>({
  translate,
  translateIn,
  ...config
}: CustomAdapterOptions<S>): Adapter<Messages<S>> {
  return {
    messages: createMessages<S>(translate),
    config: {
      ...config,
      resolveId,
      renderIn: translateIn
        ? (message, data, locale) =>
            translateIn(...uncheckedArgs<S>(resolveId(message), data), locale)
        : undefined,
    },
  };
}
