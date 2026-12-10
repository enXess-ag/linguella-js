// @ts-check
// CommonJS without a build step: Next 14 loads next.config.(m)js untranspiled.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const paraglideLoader = require('@linguella/core/paraglide-loader');

/** Picks the inline editing build of the `@linguella/*` packages. */
const CONDITION = 'linguella-inline';
const OPTIONS = /^virtual:linguella\/options$/u;

/**
 * The parts of webpack's config and Next's context this touches.
 * @typedef {{
 *   resolve: { conditionNames?: string[] },
 *   module: { rules: unknown[] },
 *   plugins: unknown[],
 *   cache?: boolean | { name?: string },
 * }} WebpackConfig
 * @typedef {{
 *   isServer: boolean,
 *   webpack: {
 *     NormalModuleReplacementPlugin: new (pattern: RegExp, file: string) => unknown,
 *   },
 * }} WebpackContext
 * @typedef {{
 *   transpilePackages?: string[],
 *   webpack?: (config: WebpackConfig, context: WebpackContext) => WebpackConfig,
 * }} NextConfig
 */

/**
 * Not `URL.canParse`: Next 14 still runs on Node 18.
 * @param {string} url
 */
function isUrl(url) {
  try {
    return Boolean(new URL(url));
  } catch {
    return false;
  }
}

/**
 * Fails the build on a mistyped connection, instead of a 404 when signing in.
 * @param {{ clientId: string, url: string }} connection
 */
function checkConnection({ clientId, url }) {
  if (!/^[\da-f]{64}$/iu.test(clientId)) {
    throw new Error(
      `linguella: connection.clientId must be the 64-character client id from your project's settings on Linguella, got "${clientId}".`,
    );
  }
  if (!isUrl(url)) {
    throw new Error(`linguella: connection.url is not a URL: "${url}".`);
  }
}

/**
 * `next start` loads the config too, where `node_modules` may be read-only;
 * the build already wrote the file then.
 * @param {string} file
 * @param {string} content
 */
function writeIfChanged(file, content) {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === content) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

/**
 * @template {NextConfig} C
 * @param {C} nextConfig
 * @param {import('./config.d.cts').LinguellaOptions} [options]
 * @returns {C}
 */
function withLinguella(nextConfig, { inline = false, connection } = {}) {
  if (inline && connection) checkConnection(connection);
  // Webpack has no virtual modules; the options come from a generated file.
  const optionsFile = path.join(
    process.cwd(),
    'node_modules/.cache/linguella/options.mjs',
  );
  if (inline) {
    writeIfChanged(
      optionsFile,
      `export const connection = ${JSON.stringify(connection ?? null)};\n`,
    );
  }

  return {
    ...nextConfig,
    // TypeScript source inside this workspace; harmless for the published build.
    transpilePackages: [
      ...(nextConfig.transpilePackages ?? []),
      '@linguella/core',
      '@linguella/overlay',
      '@linguella/next14',
    ],
    /**
     * @param {WebpackConfig} config
     * @param {WebpackContext} context
     */
    webpack(config, context) {
      const result = nextConfig.webpack
        ? nextConfig.webpack(config, context)
        : config;

      // Only the browser gets inline editing. The server renders the plain
      // runtime; the inline one waits for hydration, so both match.
      if (inline && !context.isServer) {
        // `...` keeps webpack's default conditions.
        result.resolve.conditionNames = [
          ...(result.resolve.conditionNames ?? ['...']),
          CONDITION,
        ];
        // Tags Paraglide's messages with their keys, which inline editing reads.
        result.module.rules.push({
          test: paraglideLoader.PARAGLIDE_MESSAGE_FILE,
          use: [require.resolve('@linguella/core/paraglide-loader')],
        });
        // Webpack reads `virtual:` as a URL scheme, before aliases apply.
        result.plugins.push(
          new context.webpack.NormalModuleReplacementPlugin(
            OPTIONS,
            optionsFile,
          ),
        );
        // Next's cache key ignores env variables, so a cache from a plain build
        // would be reused for an inline one, and the other way round.
        if (typeof result.cache === 'object') {
          result.cache.name = `${result.cache.name ?? 'client'}-linguella-inline`;
        }
      }
      return result;
    },
  };
}

module.exports = { withLinguella };
