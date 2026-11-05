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

/** What ICU placeholders take; intl-messageformat's `PrimitiveType`. */
type Value = string | number | bigint | boolean | null | undefined | Date;
const PRIMITIVES = new Set([
  'string',
  'number',
  'bigint',
  'boolean',
  'undefined',
]);

/**
 * The data's values ICU placeholders take. Rich-text functions are left out,
 * so `formatMessage` keeps returning a string.
 */
function values(data: unknown): Record<string, Value> {
  if (!isRecord(data)) return {};
  return Object.fromEntries(
    Object.entries(data).filter(
      (entry): entry is [string, Value] =>
        entry[1] === null ||
        entry[1] instanceof Date ||
        PRIMITIVES.has(typeof entry[1]),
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
