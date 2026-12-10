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

describe('paraglide messages', () => {
  const message = `import { getLocale } from '../runtime.js';\nexport const greeting = () => 'Hi';`;
  const transform = (inline: boolean, id: string): unknown => {
    const hook = linguella({ inline }).transform;
    return typeof hook === 'function'
      ? Reflect.apply(hook, {}, [message, id])
      : undefined;
  };
  const file = '/app/src/paraglide/messages/greeting.js';

  it('tags them only for inline editing', () => {
    expect(JSON.stringify(transform(true, file))).toContain(
      'linguella.message-id',
    );
    expect(transform(false, file)).toBe(undefined);
  });

  it("leaves the app's own modules alone, even if they import a runtime.js", () => {
    expect(transform(true, '/app/src/lib/greeting.ts')).toBe(undefined);
  });
});
