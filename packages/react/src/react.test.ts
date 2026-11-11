import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createLinguella } from '@linguella/core';
import { custom } from '@linguella/core/adapters/custom';
import { expect, it } from 'vitest';

import { LinguellaProvider, Message } from './react';

it('renders on the server', () => {
  const { m, linguella } = createLinguella(
    custom<{ hi: { name: string } }>({
      translate: (_id, data) => `Hi ${data.name}`,
      locales: ['en'],
      getLocale: () => 'en',
      setLocale: () => {},
    }),
  );

  const html = renderToString(
    createElement(
      LinguellaProvider,
      { linguella },
      createElement(Message, { message: m.hi, data: { name: 'Ada' } }),
    ),
  );

  expect(html).toBe('Hi Ada');
});

it('re-renders messages on a locale change', async () => {
  let locale = 'en';
  const { m, linguella } = createLinguella(
    custom<{ hi: undefined }>({
      translate: () => (locale === 'en' ? 'Hi' : 'Hallo'),
      locales: ['en', 'de'],
      getLocale: () => locale,
      setLocale: (next) => {
        locale = next;
      },
    }),
  );
  // Renders only <Message>, without useI18n(), so nothing above it re-renders.
  const Greeting = () => createElement(Message, { message: m.hi });
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
  const container = document.createElement('div');
  act(() => {
    createRoot(container).render(
      createElement(LinguellaProvider, { linguella }, createElement(Greeting)),
    );
  });

  await act(() => linguella.setLocale('de'));

  expect(container.textContent).toBe('Hallo');
});

it('throws outside the provider', () => {
  const { m } = createLinguella(
    custom<{ hi: undefined }>({
      translate: () => 'Hi',
      locales: ['en'],
      getLocale: () => 'en',
      setLocale: () => {},
    }),
  );

  expect(() =>
    renderToString(createElement(Message, { message: m.hi })),
  ).toThrow(/inside <LinguellaProvider>/u);
});
