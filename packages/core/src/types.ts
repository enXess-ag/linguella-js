/** A message: any function that returns its translated string. */
// `any[]` is the only parameter list every message is assignable to and that
// can still be called; `unknown[]` rejects typed messages, `never[]` calls.
// oxlint-disable-next-line typescript/no-explicit-any -- function top type
export type AnyMessage = (...args: any[]) => string;

/** The data a message takes, read from its first parameter. `undefined` = none. */
export type MessageData<F extends AnyMessage> =
  Parameters<F> extends []
    ? undefined
    : Parameters<F> extends [infer D, ...unknown[]]
      ? NoData<D, D>
      : Parameters<F> extends [(infer D)?, ...unknown[]]
        ? NoData<D, D | undefined>
        : undefined;

type NoData<D, Otherwise> =
  NonNullable<D> extends Record<string, never> ? undefined : Otherwise;

/** True only for `any`, which would otherwise match every branch below. */
type IsAny<T> = 0 extends 1 & T ? true : false;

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

/** `MessageArgs` as a component's `data` prop. */
export type MessageDataProp<D> =
  MessageArgs<D> extends []
    ? { data?: never }
    : MessageArgs<D> extends [unknown]
      ? { data: MessageArgs<D>[0] }
      : { data?: Exclude<MessageArgs<D>[0], undefined> };

export type TranslateFn = <F extends AnyMessage>(
  message: F,
  ...args: MessageArgs<MessageData<F>>
) => string;

export interface LinguellaConfig {
  resolveId: (message: AnyMessage) => string;
  locales: readonly string[];
  getLocale: () => string;
  setLocale: (locale: string) => void | Promise<void>;
  /** Called on every locale change, also those made without `setLocale`. */
  subscribeLocale?: ((listener: () => void) => void) | undefined;
  /** A message in any locale; inline editing lists every translation with it. */
  renderIn?:
    | ((message: AnyMessage, data: unknown, locale: string) => string)
    | undefined;
  /** Previews a draft with the message's data. Defaults to `{name}` placeholders. */
  formatDraft?:
    | ((template: string, data: unknown, locale: string) => string)
    | undefined;
  /** The variables a draft uses. Defaults to `{name}` placeholders. */
  variablesIn?: ((template: string) => Set<string>) | undefined;
}

/** Connects an i18n library; made by `@linguella/core/adapters/*`. */
export interface Adapter<M> {
  messages: M;
  config: LinguellaConfig;
}
