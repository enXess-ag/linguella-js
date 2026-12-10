import type { LinguellaConfig } from '../types';
import { resolveId } from './messages';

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
 * Paraglide's tooling only recognizes that import. Inline editing reads each
 * message's key from the tag the Vite and Next.js integrations add at build time.
 */
export function paraglide({ runtime }: { runtime: ParaglideRuntime }): {
  config: LinguellaConfig;
} {
  return {
    config: {
      resolveId,
      locales: runtime.locales,
      getLocale: runtime.getLocale,
      setLocale: (locale) => runtime.setLocale(locale, { reload: false }),
      // Paraglide messages take the locale as an option.
      renderIn: (message, data, locale) => message(data, { locale }),
    },
  };
}
