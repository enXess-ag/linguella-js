import type { UserConfig } from 'tsdown';

/** Shared build for the `@linguella/*` packages. */
export const config = (options: UserConfig = {}): UserConfig => ({
  entry: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.test.ts',
    '!src/**/*.fixtures.ts',
  ],
  // One output file per source file: `#linguella-runtime` and `#linguella-mode` stay imports,
  // so the consumer's bundler still picks plain or inline by condition.
  unbundle: true,
  format: 'esm',
  fixedExtension: false,
  dts: true,
  deps: {
    neverBundle: [/^#/u, 'virtual:linguella/options', /^@linguella\//u],
  },
  ...options,
});
