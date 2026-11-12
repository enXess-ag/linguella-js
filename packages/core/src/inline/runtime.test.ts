import { expect, it } from 'vitest';

import { custom } from '../adapters/custom';
import { createInlineLinguella } from './runtime';

it('remembers the latest texts of t() per message, boundedly', () => {
  const { messages: m, config } = custom<{ count: { n: number } }>({
    translate: (_id, data) => `n ${data.n}`,
    locales: ['en'],
    getLocale: () => 'en',
    setLocale: () => {},
  });
  const runtime = createInlineLinguella(config);
  for (let n = 0; n < 100; n += 1) runtime.t(m.count, { n });

  expect([...runtime.entriesForText('n 99').keys()]).toEqual(['count']);
  expect(runtime.entriesForText('n 0').size).toBe(0);
});
