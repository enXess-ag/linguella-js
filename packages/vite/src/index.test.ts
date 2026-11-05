import { describe, expect, it } from 'vitest';

import { linguella } from './index';

describe('connection', () => {
  const clientId = 'a'.repeat(64);

  it('accepts a valid connection', () => {
    expect(() =>
      linguella({
        inline: true,
        connection: { clientId, url: 'https://app.linguella.li' },
      }),
    ).not.toThrow();
  });

  it('rejects a mistyped client id or url', () => {
    expect(() =>
      linguella({
        inline: true,
        connection: { clientId: 'abc', url: 'https://app.linguella.li' },
      }),
    ).toThrow(/clientId/u);
    expect(() =>
      linguella({
        inline: true,
        connection: { clientId, url: 'app.linguella.li' },
      }),
    ).toThrow(/url/u);
  });
});
