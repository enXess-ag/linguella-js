import type { i18n as I18n } from 'i18next';

import { isRecord } from '../guards';
import { delimited } from '../inline/variables';
import type { Adapter } from '../types';
import { custom } from './custom';
import type { Messages, MessageSchema } from './messages';

export type {
  Messages,
  MessageSchema,
  WeakMessageData,
  WeakMessageSchema,
} from './messages';

const options = (data: unknown) => (isRecord(data) ? data : {});

/**
 * Connects an initialized i18next instance. Locales come from its `resources`
 * (or `supportedLngs`), drafts use its interpolation prefix and suffix.
 */
export function i18next<S extends MessageSchema>(
  i18n: I18n,
): Adapter<Messages<S>> {
  const { resources, supportedLngs, interpolation } = i18n.options;
  const { interpolate, variablesIn } = delimited(
    interpolation?.prefix ?? '{{',
    interpolation?.suffix ?? '}}',
  );

  return custom<S>({
    translate: (id, data) => i18n.t(id, options(data)),
    translateIn: (id, data, locale) =>
      i18n.getFixedT(locale)(id, options(data)),
    locales: resources
      ? Object.keys(resources)
      : supportedLngs === false || supportedLngs === undefined
        ? []
        : supportedLngs.filter((locale) => locale !== 'cimode'),
    // `language` can be `en-US` while the resources are `en`.
    getLocale: () => i18n.resolvedLanguage ?? i18n.language,
    setLocale: async (locale) => {
      await i18n.changeLanguage(locale);
    },
    subscribeLocale: (listener) => {
      i18n.on('languageChanged', listener);
    },
    formatDraft: interpolate,
    variablesIn,
  });
}
