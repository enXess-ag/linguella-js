/**
 * A message is any function that returns its translated string.
 * Paraglide's compiled messages already are one; string-keyed libraries get
 * them from `createMessages()`. Call sites reference them statically
 * (`m.cart_items`), which is what keeps per-message tree-shaking intact.
 */
// `any[]` is the only parameter list every message is assignable to and that
// can still be called; `unknown[]` rejects typed messages, `never[]` calls.
// oxlint-disable-next-line typescript/no-explicit-any -- function top type
export type AnyMessage = (...args: any[]) => string;

/** The data a message takes, read from its first parameter. `undefined` = none. */
export type MessageData<F extends AnyMessage> =
  Parameters<F> extends []
    ? undefined
    : Parameters<F> extends [(infer D)?, ...unknown[]]
      ? NonNullable<D> extends Record<string, never>
        ? undefined
        : D
      : undefined;

/** True only for `any`, which would otherwise match every branch below. */
export type IsAny<T> = 0 extends 1 & T ? true : false;

/** The arguments after the message: none, optional or required data. */
export type MessageArgs<D> =
  IsAny<D> extends true
    ? [data?: unknown]
    : [D] extends [undefined]
      ? []
      : undefined extends D
        ? [data?: Exclude<D, undefined>]
        : {} extends D
          ? [data?: D]
          : [data: D];

export type TranslateFn = <F extends AnyMessage>(
  message: F,
  ...args: MessageArgs<MessageData<F>>
) => string;

export interface LinguellaConfig {
  resolveId: (message: AnyMessage) => string;
  /** Every locale the app can switch to. */
  locales: readonly string[];
  /** The library's current locale. */
  getLocale: () => string;
  /** Switches the library's locale; adapters re-render once it settles. */
  setLocale: (locale: string) => void | Promise<void>;
  /** Calls `listener` when the library's locale changes, also by other means than `setLocale`. */
  subscribeLocale?: ((listener: () => void) => void) | undefined;
  /**
   * Renders a message in any locale, not just the current one. Inline editing
   * uses it to list all translations and to hint at missing ones; without it,
   * only the current locale is shown.
   */
  renderIn?:
    | ((message: AnyMessage, data: unknown, locale: string) => string)
    | undefined;
  /**
   * Fills a draft's variables to preview it in place. Defaults to replacing
   * `{name}` placeholders; libraries with other syntax (`{{name}}`, ICU) pass
   * their own.
   */
  formatDraft?:
    | ((template: string, data: unknown, locale: string) => string)
    | undefined;
  /** The variable names a draft uses, to warn about missing ones. Defaults to `{name}`. */
  variablesIn?: ((template: string) => Set<string>) | undefined;
}

/**
 * Connects an i18n library: its messages and how Linguella drives it. Made by
 * the functions in `@linguella/core/adapters/*`.
 */
export interface Adapter<M> {
  messages: M;
  config: LinguellaConfig;
}
