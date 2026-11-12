import type { AnyMessage, LinguellaConfig } from '../types';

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

/**
 * Returns no `m`: import it from `./paraglide/messages` in components, since
 * Paraglide's tooling only recognizes that import.
 */
export function paraglide({
  messages,
  runtime,
}: {
  /** The generated `m`, to read message ids from. */
  messages: object;
  runtime: ParaglideRuntime;
}): { config: LinguellaConfig } {
  // Not the function names: keys like `checkout.title` compile to
  // `checkout_title`, and minifiers mangle them. Built on first use, since
  // only inline editing asks.
  let ids: Map<unknown, string> | undefined;

  return {
    config: {
      resolveId(message: AnyMessage) {
        ids ??= new Map(
          Object.entries(messages).map(([key, value]) => [value, key]),
        );
        return ids.get(message) ?? '';
      },
      locales: runtime.locales,
      getLocale: runtime.getLocale,
      setLocale: (locale) => runtime.setLocale(locale, { reload: false }),
      // Paraglide messages take the locale as an option.
      renderIn: (message, data, locale) => message(data, { locale }),
    },
  };
}
