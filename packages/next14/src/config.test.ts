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
  plugins: unknown[];
  cache: { name: string };
};
type WebpackContext = {
  isServer: boolean;
  webpack: { NormalModuleReplacementPlugin: unknown };
};

/** Runs the wrapped `webpack` function on a minimal browser config. */
function browserCache(inline: boolean): unknown {
  const own = {
    webpack: (config: WebpackConfig, _context: WebpackContext) => config,
  };
  return withLinguella(own, { inline }).webpack(
    { resolve: {}, plugins: [], cache: { name: 'client-production' } },
    { isServer: false, webpack: { NormalModuleReplacementPlugin: vi.fn() } },
  ).cache;
}

it('keeps the webpack caches of plain and inline builds apart', () => {
  expect(browserCache(false)).toEqual({ name: 'client-production' });
  expect(browserCache(true)).toEqual({
    name: 'client-production-linguella-inline',
  });
});
