import { createElement } from 'react';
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
