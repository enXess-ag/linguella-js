import type { Adapter, AnyMessage } from '../types';

/** The parts of Paraglide's generated `runtime.js` the adapter needs. */
export interface ParaglideRuntime {
  locales: readonly string[];
  getLocale: () => string;
  // A method, so Paraglide's `setLocale(locale: 'en' | 'de')` fits: its locale
  // union is narrower than `string`.
  setLocale(
    locale: string,
    options?: { reload?: boolean },
  ): void | Promise<void>;
}

export function paraglide<M>({
  messages,
  runtime,
}: {
  /** The generated `m`. */
  messages: M;
  runtime: ParaglideRuntime;
}): Adapter<M> {
  return {
    messages,
    config: {
      resolveId: (message: AnyMessage) => message.name,
      locales: runtime.locales,
      getLocale: runtime.getLocale,
      setLocale: (locale) => runtime.setLocale(locale, { reload: false }),
      // Paraglide messages take the locale as an option.
      renderIn: (message, data, locale) => message(data, { locale }),
    },
  };
}
