import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { withLinguella } from './config';

const connection = {
  clientId: 'a'.repeat(64),
  url: 'https://app.linguella.li',
};
let project = '';

/** An alias's target for the browser. */
const browser = (alias: unknown): unknown =>
  typeof alias === 'object' && alias !== null
    ? Reflect.get(alias, 'browser')
    : undefined;

beforeEach(() => {
  project = fs.mkdtempSync(path.join(os.tmpdir(), 'linguella-next-'));
  vi.spyOn(process, 'cwd').mockReturnValue(project);
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(project, { recursive: true, force: true });
});

describe('withLinguella', () => {
  it('leaves the config alone without inline editing', () => {
    const config = { reactStrictMode: true };
    expect(withLinguella(config)).toBe(config);
  });

  it('aliases the inline entries for the browser and keeps your aliases', () => {
    const config = withLinguella(
      {
        reactStrictMode: true,
        turbopack: { resolveAlias: { mine: './mine.js' }, debugIds: true },
      },
      { inline: true, connection },
    );
    const aliases = config.turbopack?.resolveAlias ?? {};

    expect(config.reactStrictMode).toBe(true);
    expect(config.turbopack?.debugIds).toBe(true);
    expect(aliases['mine']).toBe('./mine.js');

    const [runtime, mode, options] = [
      browser(aliases['#linguella-runtime']),
      browser(aliases['#linguella-mode']),
      aliases['virtual:linguella/options'],
    ].map((target) => {
      if (typeof target !== 'string') throw new TypeError('not a path');
      // Project-relative, which is how Turbopack resolves aliases.
      expect(target).toMatch(/^\.\//u);
      const file = path.resolve(project, target);
      expect(fs.existsSync(file)).toBe(true);
      return file;
    });

    expect(runtime).toMatch(/inline[/\\]entry\.(?:ts|js)$/u);
    expect(mode).toMatch(/inline\.(?:tsx|js)$/u);
    expect(fs.readFileSync(String(options), 'utf8')).toBe(
      `export const connection = ${JSON.stringify(connection)};\n`,
    );
  });

  it('tags Paraglide messages in the browser and keeps your rules', () => {
    const config = withLinguella(
      { turbopack: { rules: { '*.svg': { loaders: ['svgr'] } } } },
      { inline: true },
    );
    expect(config.turbopack?.rules).toMatchObject({
      '*.svg': { loaders: ['svgr'] },
      '**/messages/*.js': { loaders: ['@linguella/core/paraglide-loader'] },
    });
  });

  it('fails on a mistyped connection', () => {
    expect(() =>
      withLinguella(
        {},
        { inline: true, connection: { ...connection, clientId: 'abc' } },
      ),
    ).toThrow(/clientId/u);
  });
});
