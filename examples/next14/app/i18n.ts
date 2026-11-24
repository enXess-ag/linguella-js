// Import only from client components: the runtime holds browser state.
import { createInstance } from 'i18next';
import { createLinguella } from '@linguella/core';
import { i18next } from '@linguella/core/adapters/i18next';

import en from '../messages/en.json';
import de from '../messages/de.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}

const i18n = createInstance();
// Synchronous with `initAsync: false`; nothing to wait for.
void i18n.init({
  lng: 'en',
  fallbackLng: 'en',
  resources: { en: { translation: en }, de: { translation: de } },
  // The shared JSON files use single-brace placeholders: `{count}`.
  interpolation: { prefix: '{', suffix: '}', escapeValue: false },
  initAsync: false,
});

export const { m, linguella } = createLinguella(i18next(i18n));
