import type { AnyMessage, MessageArgs } from '../types';

/**
 * Describes a string-keyed library's messages: `{ [id]: data }`.
 * Use `undefined` for messages without parameters.
 *
 * @example
 *   type AppMessages = {
 *     welcome: undefined;
 *     cart_items: { count: number };
 *     sign_off: { name?: string }; // all-optional → data is optional too
 *   };
 */
export type MessageSchema = object;

/** Loose data for messages not (yet) described precisely: optional, any shape. */
export type WeakMessageData = Record<string, unknown> | undefined;

/**
 * For gradual adoption: every message accepts optional, untyped data.
 * Pass your keys to keep key checking, or omit them to allow any key.
 * Intersect with a precise schema to tighten messages one by one.
 *
 * @example
 *   type AppMessages = WeakMessageSchema<keyof typeof en> & {
 *     cart_items: { count: number };
 *   };
 */
export type WeakMessageSchema<K extends string = string> = Record<
  K,
  WeakMessageData
>;

/** Keys of `S`, minus those that can't be messages (see the proxy below). */
export type MessageId<S extends MessageSchema> = Exclude<
  Extract<keyof S, string>,
  'then' | keyof typeof Object.prototype
>;

const MESSAGE_ID: unique symbol = Symbol.for('linguella.message-id');

export type Messages<S extends MessageSchema> = {
  readonly [K in MessageId<S>]: ((...args: MessageArgs<S[K]>) => string) & {
    readonly [MESSAGE_ID]: K;
  };
};

/** `m.cart_items` calls `translate('cart_items', data)`; each key's function is created once. */
export function createMessages<S extends MessageSchema>(
  translate: (id: MessageId<S>, data: S[MessageId<S>]) => string,
): Messages<S> {
  const cache = new Map<string, AnyMessage>();
  const messageFor = (key: string): AnyMessage => {
    let message = cache.get(key);
    if (!message) {
      message = Object.assign(
        (data?: unknown) => translate(...uncheckedArgs<S>(key, data)),
        { [MESSAGE_ID]: key },
      );
      cache.set(key, message);
    }
    return message;
  };

  // oxlint-disable-next-line typescript/consistent-type-assertions, typescript/no-unsafe-type-assertion -- the proxy creates each message on access, so the target never has them
  return new Proxy(
    {},
    {
      // Not message ids: symbols, `then` (would make the object look like a
      // Promise to `await`) and built-ins like `toString` or `constructor`.
      get: (_target, key) =>
        typeof key === 'string' && key !== 'then' && !(key in Object.prototype)
          ? messageFor(key)
          : undefined,
    },
  ) as Messages<S>;
}

// Ids come from property names at runtime and the schema exists only as a
// type, so they're trusted, not checked.
export function uncheckedArgs<S extends MessageSchema>(
  id: string,
  data: unknown,
): [id: MessageId<S>, data: S[MessageId<S>]] {
  // oxlint-disable-next-line typescript/consistent-type-assertions, typescript/no-unsafe-type-assertion -- trusted, see above
  return [id, data] as [MessageId<S>, S[MessageId<S>]];
}

export function resolveId(message: AnyMessage): string {
  return MESSAGE_ID in message && typeof message[MESSAGE_ID] === 'string'
    ? message[MESSAGE_ID]
    : '';
}
