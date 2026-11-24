import type {
  DefaultNamespace,
  i18n as I18n,
  InterpolationMap,
  ParseKeys,
  TFunction,
  TFunctionReturn,
} from 'i18next';

import { isRecord } from '../guards';
import { delimited } from '../inline/variables';
import type { Adapter } from '../types';
import { custom } from './custom';
import type { Messages, MessageSchema, WeakMessageData } from './messages';

const options = (data: unknown) => (isRecord(data) ? data : {});

/** i18next types `t` per key; ids here are only known at runtime (and checked at `m.*` call sites). */
const untyped = (t: TFunction) =>
  // oxlint-disable-next-line typescript/consistent-type-assertions, typescript/no-unsafe-type-assertion -- see above
  t as unknown as (key: string, options: Record<string, unknown>) => string;

/** Placeholders i18next can read from a message; none from a plain `string` (e.g. JSON imports). */
type DataFor<Ret> = string extends Ret
  ? WeakMessageData
  : InterpolationMap<Ret>;

/**
 * Messages as i18next types them: keys and placeholders from your
 * `CustomTypeOptions` resources. Without declared resources, any key with
 * loose data.
 */
export type I18nextSchema = {
  [K in ParseKeys]: DataFor<TFunctionReturn<DefaultNamespace, K, {}>>;
};

/**
 * Connects an initialized i18next instance. Locales come from its `resources`
 * (or `supportedLngs`), drafts use its interpolation prefix and suffix.
 */
export function i18next<S extends MessageSchema = I18nextSchema>(
  i18n: I18n,
): Adapter<Messages<S>> {
  const { resources, supportedLngs, interpolation } = i18n.options;
  const { interpolate, variablesIn } = delimited(
    interpolation?.prefix ?? '{{',
    interpolation?.suffix ?? '}}',
  );

  return custom<S>({
    translate: (id, data) => untyped(i18n.t)(id, options(data)),
    translateIn: (id, data, locale) =>
      untyped(i18n.getFixedT(locale))(id, options(data)),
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
