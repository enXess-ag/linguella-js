import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { useState, type ReactNode } from 'react';

import { createLinguella, type WeakMessageSchema } from '@linguella/core';
import { formatjs } from '@linguella/core/adapters/formatjs';
import { i18next } from '@linguella/core/adapters/i18next';
import { paraglide } from '@linguella/core/adapters/paraglide';
import { LinguellaProvider, Message, useI18n } from '@linguella/react';

import { m as paraglideMessages } from './paraglide/messages';
import * as paraglideRuntime from './paraglide/runtime';
import en from '../messages/en.json';
import de from '../messages/de.json';

const { m: pm, linguella: paraglideLinguella } = createLinguella(
  paraglide({ messages: paraglideMessages, runtime: paraglideRuntime }),
);

type AppMessages = {
  translation_key: undefined;
  translation_key_via_message: undefined;
  translation_key_with_parameters: { count: number };
  translation_key_with_parameters_via_message: { count: number };
};

const i18n = createInstance();
// Synchronous with `initAsync: false`; nothing to wait for.
void i18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  resources: { en: { translation: en }, de: { translation: de } },
  // The shared JSON files use single-brace placeholders: `{count}`.
  interpolation: { prefix: '{', suffix: '}', escapeValue: false },
  initAsync: false,
});

const { m: im, linguella: i18nLinguella } = createLinguella(
  i18next<WeakMessageSchema<keyof typeof en>>(i18n),
);

const { m: rm, linguella: intlLinguella } = createLinguella(
  formatjs<AppMessages>({ messages: { en, de }, locale: 'en' }),
);

const demos = {
  Paraglide: { linguella: paraglideLinguella, Main: ParaglideMain },
  i18next: { linguella: i18nLinguella, Main: I18nextMain },
  FormatJS: { linguella: intlLinguella, Main: FormatjsMain },
};

const isLibrary = (name: string): name is keyof typeof demos => name in demos;

function App(): ReactNode {
  const [library, setLibrary] = useState<keyof typeof demos>('Paraglide');
  const { linguella, Main } = demos[library];

  return (
    <>
      <nav>
        {Object.keys(demos)
          .filter((name) => isLibrary(name))
          .map((name) => (
            <button
              key={name}
              disabled={name === library}
              onClick={() => setLibrary(name)}
            >
              {name}
            </button>
          ))}
      </nav>
      <h2>{library}</h2>
      <LinguellaProvider key={library} linguella={linguella}>
        <Main />
      </LinguellaProvider>
    </>
  );
}

function ParaglideMain() {
  const { t } = useI18n();

  return (
    <main>
      <LocaleSwitcher />
      <section>{t(pm.translation_key)}</section>
      <section>
        <Message message={pm.translation_key_via_message} />
      </section>
      <section>{t(pm.translation_key_with_parameters, { count: 2 })}</section>
      <section>
        <Message
          message={pm.translation_key_with_parameters_via_message}
          data={{ count: 2 }}
        />
      </section>
    </main>
  );
}

function I18nextMain() {
  const { t } = useI18n();

  return (
    <main>
      <LocaleSwitcher />
      <section>{t(im.translation_key)}</section>
      <section>
        <Message message={im.translation_key_via_message} />
      </section>
      <section>{t(im.translation_key_with_parameters, { count: 2 })}</section>
      <section>
        <Message
          message={im.translation_key_with_parameters_via_message}
          data={{ count: 2 }}
        />
      </section>
    </main>
  );
}

function FormatjsMain() {
  const { t } = useI18n();

  return (
    <main>
      <LocaleSwitcher />
      <section>{t(rm.translation_key)}</section>
      <section>
        <Message message={rm.translation_key_via_message} />
      </section>
      <section>{t(rm.translation_key_with_parameters, { count: 2 })}</section>
      <section>
        <Message
          message={rm.translation_key_with_parameters_via_message}
          data={{ count: 2 }}
        />
      </section>
    </main>
  );
}

function LocaleSwitcher() {
  const { locale, locales, setLocale } = useI18n();

  return (
    <nav>
      {locales.map((l) => (
        <button
          key={l}
          disabled={l === locale}
          onClick={() => {
            void setLocale(l);
          }}
        >
          {l}
        </button>
      ))}
    </nav>
  );
}

export default App;
