import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { checkConnection, type Connection } from '@linguella/core/config';
import type { NextConfig } from 'next';

export interface LinguellaOptions {
  /**
   * Builds the browser bundle with the inspector and editor overlay. Off,
   * none of their code ends up in the bundle.
   */
  inline?: boolean | undefined;
  /** The Linguella project to sign in to and edit; without it, inspect only. */
  connection?: Connection | undefined;
}

const require = createRequire(import.meta.url);

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null
    ? Reflect.get(value, key)
    : undefined;

/** The inline entry of a package's subpath import, from its own `imports`. */
function inlineEntry(name: string, specifier: string): string {
  const manifest = require.resolve(`${name}/package.json`);
  const json: unknown = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  const target = field(
    field(field(json, 'imports'), specifier),
    'linguella-inline',
  );
  if (typeof target !== 'string') {
    throw new TypeError(
      `linguella: ${name} has no inline entry for ${specifier}.`,
    );
  }
  return fromProject(path.join(path.dirname(manifest), target));
}

/**
 * Turbopack's aliases resolve from the project, as `./`-relative paths; it
 * ignores absolute ones.
 * shortcut: takes the project from the working directory, so `next build <dir>`
 * run from elsewhere breaks the aliases; take Next's `dir` if clients need that.
 */
function fromProject(file: string): string {
  return `./${path.relative(process.cwd(), file).split(path.sep).join('/')}`;
}

/**
 * Wraps your Next config to add Linguella. With `inline`, the browser bundle
 * gets inline editing; the server keeps rendering the plain messages, and the
 * browser switches over once hydrated.
 */
export function withLinguella(
  nextConfig: NextConfig = {},
  { inline = false, connection }: LinguellaOptions = {},
): NextConfig {
  if (!inline) return nextConfig;
  if (connection) checkConnection(connection);

  // Turbopack has no virtual modules; the options come from a generated file.
  const optionsFile = path.join(
    process.cwd(),
    'node_modules/.cache/linguella/options.mjs',
  );
  const options = `export const connection = ${JSON.stringify(connection ?? null)};\n`;
  // `next start` loads the config too, where `node_modules` may be read-only;
  // the build already wrote the file then.
  if (
    !fs.existsSync(optionsFile) ||
    fs.readFileSync(optionsFile, 'utf8') !== options
  ) {
    fs.mkdirSync(path.dirname(optionsFile), { recursive: true });
    fs.writeFileSync(optionsFile, options);
  }

  return {
    ...nextConfig,
    turbopack: {
      ...nextConfig.turbopack,
      resolveAlias: {
        ...nextConfig.turbopack?.resolveAlias,
        // Turbopack takes no custom export conditions, so the inline entries
        // are aliased in, for the browser only.
        '#linguella-runtime': {
          browser: inlineEntry('@linguella/core', '#linguella-runtime'),
        },
        '#linguella-mode': {
          browser: inlineEntry('@linguella/react', '#linguella-mode'),
        },
        'virtual:linguella/options': fromProject(optionsFile),
      },
      rules: {
        ...nextConfig.turbopack?.rules,
        // Tags Paraglide's messages with their keys, which inline editing reads.
        // The loader skips other modules; the content check spares it most.
        '**/messages/*.js': {
          condition: { all: ['browser', { content: /\.\.\/runtime\.js/u }] },
          loaders: ['@linguella/core/paraglide-loader'],
        },
      },
    },
  };
}
