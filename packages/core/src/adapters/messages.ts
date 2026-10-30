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

export type MessageId<S extends MessageSchema> = Extract<keyof S, string>;

const MESSAGE_ID: unique symbol = Symbol.for('linguella.message-id');

export type Messages<S extends MessageSchema> = {
  readonly [K in MessageId<S>]: ((...args: MessageArgs<S[K]>) => string) & {
    readonly [MESSAGE_ID]: K;
  };
};

/**
 * Wraps any string-based `t(key, data)` so it can be used like Paraglide's `m`:
 * `m.cart_items` is a function that calls `translate('cart_items', data)`.
 * Each function is created once per key, so its identity is stable.
 *
 * @example
 *   export const m = createMessages<AppMessages>((id, data) => i18next.t(id, data));
 */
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

/**
 * An id and data as `translate` expects them. Ids come from property names at
 * runtime, while the schema only exists at the type level, so they can't be
 * checked against it, only trusted.
 */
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
