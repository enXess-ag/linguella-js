import { createIntl, type IntlShape } from '@formatjs/intl';

import { isRecord } from '../guards';
import type { Adapter } from '../types';
import { custom } from './custom';
import type { Messages, MessageSchema } from './messages';

export type {
  Messages,
  MessageSchema,
  WeakMessageData,
  WeakMessageSchema,
} from './messages';

/** The data's string and number values, the ones ICU placeholders take. */
function values(data: unknown): Record<string, string | number> {
  if (!isRecord(data)) return {};
  return Object.fromEntries(
    Object.entries(data).filter(
      (entry): entry is [string, string | number] =>
        typeof entry[1] === 'string' || typeof entry[1] === 'number',
    ),
  );
}

/**
 * Connects ICU messages formatted with FormatJS, the engine behind
 * react-intl. Owns the `IntlShape` per locale; drafts are ICU too, so plurals
 * preview correctly while typing.
 */
export function formatjs<S extends MessageSchema>({
  messages,
  locale: initial,
}: {
  /** Locale → id → ICU message. */
  messages: Record<string, Record<string, string>>;
  locale: string;
}): Adapter<Messages<S>> {
  const intls = new Map<string, IntlShape>();
  const intlFor = (locale: string): IntlShape => {
    let found = intls.get(locale);
    if (!found) {
      found = createIntl({ locale, messages: messages[locale] ?? {} });
      intls.set(locale, found);
    }
    return found;
  };
  let intl = intlFor(initial);

  return custom<S>({
    translate: (id, data) => intl.formatMessage({ id }, values(data)),
    translateIn: (id, data, locale) =>
      intlFor(locale).formatMessage({ id }, values(data)),
    formatDraft: (template, data, locale) =>
      createIntl({
        locale,
        messages: { draft: template },
        onError: () => {},
      }).formatMessage({ id: 'draft' }, values(data)),
    locales: Object.keys(messages),
    getLocale: () => intl.locale,
    setLocale: (locale) => {
      intl = intlFor(locale);
    },
  });
}
