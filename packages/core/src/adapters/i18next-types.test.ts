import { createInstance } from 'i18next';
import { expect, it } from 'vitest';

import { i18next } from './i18next';

const translation = {
  hi: 'Hi {{name}}',
  plain: 'Hello',
  items_one: '{{count}} item',
  items_other: '{{count}} items',
} as const;

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof translation };
  }
}

it('derives message types from CustomTypeOptions', async () => {
  const i18n = createInstance();
  await i18n.init({ lng: 'en', resources: { en: { translation } } });
  const { messages: m } = i18next(i18n);

  expect(m.hi({ name: 'Ada' })).toBe('Hi Ada');
  expect(m.plain()).toBe('Hello');
  expect(m.items({ count: 2 })).toBe('2 items');

  // @ts-expect-error -- `name` is required
  m.hi();
  // @ts-expect-error -- unknown placeholder
  m.hi({ nme: 'Ada' });
  // @ts-expect-error -- unknown key
  void m.nope;
});
