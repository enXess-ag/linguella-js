import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { withLinguella } from './config.cjs';

let project = '';

beforeEach(() => {
  project = fs.mkdtempSync(path.join(os.tmpdir(), 'linguella-next14-'));
  vi.spyOn(process, 'cwd').mockReturnValue(project);
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(project, { recursive: true, force: true });
});

type WebpackConfig = {
  resolve: object;
  module: { rules: unknown[] };
  plugins: unknown[];
  cache: { name: string };
};
type WebpackContext = {
  isServer: boolean;
  webpack: { NormalModuleReplacementPlugin: unknown };
};

/** Runs the wrapped `webpack` function on a minimal browser config. */
function browserConfig(inline: boolean): WebpackConfig {
  const own = {
    webpack: (config: WebpackConfig, _context: WebpackContext) => config,
  };
  return withLinguella(own, { inline }).webpack(
    {
      resolve: {},
      module: { rules: [] },
      plugins: [],
      cache: { name: 'client-production' },
    },
    { isServer: false, webpack: { NormalModuleReplacementPlugin: vi.fn() } },
  );
}

it('keeps the webpack caches of plain and inline builds apart', () => {
  expect(browserConfig(false).cache).toEqual({ name: 'client-production' });
  expect(browserConfig(true).cache).toEqual({
    name: 'client-production-linguella-inline',
  });
});

it('tags Paraglide messages only for inline editing', () => {
  expect(browserConfig(false).module.rules).toEqual([]);
  const { rules } = browserConfig(true).module;
  expect(rules).toHaveLength(1);
  expect(JSON.stringify(rules)).toMatch(/paraglide-loader\.cjs"\]/u);
});
