import { describe, expect, it } from 'vitest';

import { paraglide } from './adapters/paraglide';
import paraglideLoader from './paraglide-loader.cjs';
import type { AnyMessage } from './types';

const { tagParaglideMessages } = paraglideLoader;

const isMessage = (value: unknown): value is AnyMessage =>
  typeof value === 'function';

describe('tagParaglideMessages', () => {
  // Paraglide's output, trimmed: `message-modules` has one message per file,
  // `locale-modules` all of them in `_index.js`.
  const runtimeImport = `import { getLocale } from '../runtime.js';`;
  const messageModule = `${runtimeImport}
const checkout_title = (inputs = {}, options = {}) => "Checkout";
export { checkout_title as "checkout.title" }`;
  const localeModules = `/* eslint-disable */
import { getLocale } from "../runtime.js"
import * as __en from "./en.js"
export const greeting = () => __en.greeting();
export const farewell = () => __en.farewell();`;

  it("tags messages with Paraglide's keys, which resolveId reads", async () => {
    const tagged = tagParaglideMessages(messageModule);
    expect(tagged).toBeDefined();
    const runnable = (tagged ?? '').replace(runtimeImport, '');
    const module: unknown = await import(
      `data:text/javascript,${encodeURIComponent(runnable)}`
    );
    const message: unknown =
      typeof module === 'object' && module !== null
        ? Reflect.get(module, 'checkout.title')
        : undefined;
    const { config } = paraglide({
      runtime: { locales: ['en'], getLocale: () => 'en', setLocale: () => {} },
    });
    expect(isMessage(message) && config.resolveId(message)).toBe(
      'checkout.title',
    );
  });

  it('tags every message of a locale-modules index', () => {
    expect(tagParaglideMessages(localeModules)).toContain(
      `Object.defineProperty(farewell, Symbol.for('linguella.message-id'), { value: "farewell" });`,
    );
    expect(tagParaglideMessages(localeModules)).toContain('value: "greeting"');
  });

  it('returns other sources unchanged, as a loader', () => {
    expect(paraglideLoader(`export const locales = ['en'];`)).toBe(
      `export const locales = ['en'];`,
    );
    expect(paraglideLoader(localeModules)).toContain('value: "farewell"');
  });

  it('leaves other modules alone', () => {
    expect(tagParaglideMessages(`export const locales = ['en'];`)).toBe(
      undefined,
    );
    // Locale files only mention the runtime in type comments.
    expect(
      tagParaglideMessages(
        `/** @typedef {import('../runtime.js').LocalizedString} L */\nexport const greeting = () => 'Hi';`,
      ),
    ).toBe(undefined);
  });
});
