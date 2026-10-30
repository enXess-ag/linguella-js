'use client';

import type { ReactNode } from 'react';
import { Message, useI18n } from '@linguella/next14';

import { m } from './i18n';

export function Demo(): ReactNode {
  const { t, locale, locales, setLocale } = useI18n();

  return (
    <main>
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
      <section>{t(m.translation_key)}</section>
      <section>
        <Message message={m.translation_key_via_message} />
      </section>
      <section>{t(m.translation_key_with_parameters, { count: 2 })}</section>
      <section>
        <Message
          message={m.translation_key_with_parameters_via_message}
          data={{ count: 2 }}
        />
      </section>
    </main>
  );
}
