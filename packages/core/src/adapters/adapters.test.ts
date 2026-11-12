import { createInstance } from 'i18next';
import { describe, expect, it, vi } from 'vitest';

import { createLinguella } from '../create';
import { custom } from './custom';
import { formatjs } from './formatjs';
import { i18next } from './i18next';
import { paraglide } from './paraglide';

describe('custom', () => {
  const { messages: m, config } = custom<{ greet: { name: string } }>({
    translate: (id, data) => `${id}:${data.name}`,
    locales: ['en'],
    getLocale: () => 'en',
    setLocale: () => {},
  });

  it('calls translate with the id and data', () => {
    expect(m.greet({ name: 'Ada' })).toBe('greet:Ada');
  });

  it('keeps each message stable and resolves its id', () => {
    expect(m.greet).toBe(m.greet);
    expect(config.resolveId(m.greet)).toBe('greet');
  });

  it('is not mistaken for a promise', async () => {
    expect(await Promise.resolve(m)).toBe(m);
  });
});

describe('formatjs', () => {
  type Schema = {
    when: { d: Date };
    flag: { on: boolean };
    items: { count: number };
  };
  const make = () =>
    formatjs<Schema>({
      messages: {
        en: {
          when: 'On {d, date, short}',
          flag: 'Is {on, select, true {on} other {off}}',
          items: '{count, plural, one {# item} other {# items}}',
        },
        de: { items: '{count, plural, one {# Artikel} other {# Artikel}}' },
      },
      locale: 'en',
    });

  it('formats dates and booleans', () => {
    const { messages: m } = make();
    expect(m.when({ d: new Date(2026, 0, 2) })).toBe('On 1/2/26');
    expect(m.flag({ on: true })).toBe('Is on');
  });

  it('switches locale and renders in any locale', async () => {
    const { messages: m, config } = make();
    expect(config.renderIn?.(m.items, { count: 2 }, 'de')).toBe('2 Artikel');
    await config.setLocale('de');
    expect(config.getLocale()).toBe('de');
    expect(m.items({ count: 1 })).toBe('1 Artikel');
  });

  it('previews ICU drafts', () => {
    const { config } = make();
    expect(
      config.formatDraft?.(
        '{n, plural, one {# x} other {# xs}}',
        { n: 3 },
        'en',
      ),
    ).toBe('3 xs');
  });
});

async function initI18n(lng: string) {
  const i18n = createInstance();
  await i18n.init({
    lng,
    fallbackLng: 'en',
    resources: {
      en: { translation: { hi: 'Hi {{name}}' } },
      de: { translation: { hi: 'Hallo {{name}}' } },
    },
  });
  return i18n;
}

const makeI18next = async (lng: string) =>
  i18next<{ hi: { name: string } }>(await initI18n(lng));

describe('i18next', () => {
  it('follows locale changes made on i18next directly', async () => {
    const i18n = await initI18n('en');
    const { linguella } = createLinguella(i18next(i18n));
    const listener = vi.fn<() => void>();
    linguella.subscribe(listener);

    await i18n.changeLanguage('de');

    expect(linguella.getSnapshot().locale).toBe('de');
    expect(listener).toHaveBeenCalled();
  });

  it('reports the resolved locale for a regional language', async () => {
    const { config } = await makeI18next('en-US');
    expect(config.locales).toEqual(['en', 'de']);
    expect(config.getLocale()).toBe('en');
  });

  it('translates in the current and any locale', async () => {
    const { messages: m, config } = await makeI18next('en');
    expect(m.hi({ name: 'Ada' })).toBe('Hi Ada');
    expect(config.renderIn?.(m.hi, { name: 'Ada' }, 'de')).toBe('Hallo Ada');
    await config.setLocale('de');
    expect(m.hi({ name: 'Ada' })).toBe('Hallo Ada');
  });

  it('uses its interpolation syntax for drafts', async () => {
    const { config } = await makeI18next('en');
    expect(config.formatDraft?.('Hey {{ name }}', { name: 'Ada' }, 'en')).toBe(
      'Hey Ada',
    );
    expect(config.variablesIn?.('{{a}} {b} {{ c }}')).toEqual(
      new Set(['a', 'c']),
    );
  });
});

// Shaped like a compiled Paraglide message. Paraglide compiles the key
// `cart-items` to a function named `cart_items`.
function cart_items(
  data: { count: number },
  options?: { locale?: string },
): string {
  return `${options?.locale ?? 'current'}:${data.count}`;
}

describe('paraglide', () => {
  const runtime = {
    locales: ['en', 'de'],
    getLocale: () => 'en',
    setLocale: vi.fn(),
  };
  const { config } = paraglide({
    messages: { 'cart-items': cart_items },
    runtime,
  });

  it('reads ids from the keys of `m`, not function names', () => {
    expect(config.resolveId(cart_items)).toBe('cart-items');
    expect(config.renderIn?.(cart_items, { count: 2 }, 'de')).toBe('de:2');
  });

  it('switches locale without reloading the page', async () => {
    await config.setLocale('de');
    expect(runtime.setLocale).toHaveBeenCalledWith('de', { reload: false });
  });

  it('returns no `m`, so apps import it from Paraglide', () => {
    const result = createLinguella(
      paraglide({ messages: { 'cart-items': cart_items }, runtime }),
    );
    expect(result).not.toHaveProperty('m');
    // @ts-expect-error -- no `m` on the Paraglide result
    void result.m;
  });
});
