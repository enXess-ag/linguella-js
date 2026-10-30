// @ts-check
// CommonJS without a build step: Next 14 loads next.config.(m)js untranspiled.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

/** Picks the inline editing build of the `@linguella/*` packages. */
const CONDITION = 'linguella-inline';
const OPTIONS = /^virtual:linguella\/options$/u;

/**
 * The parts of webpack's config and Next's context this touches.
 * @typedef {{
 *   resolve: { conditionNames?: string[] },
 *   plugins: unknown[],
 *   optimization: { minimize?: boolean },
 * }} WebpackConfig
 * @typedef {{
 *   isServer: boolean,
 *   dev: boolean,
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
 * @template {NextConfig} C
 * @param {C} nextConfig
 * @param {import('./config.d.cts').LinguellaOptions} [options]
 * @returns {C}
 */
function withLinguella(nextConfig, { inline = false, connection } = {}) {
  // Webpack has no virtual modules; the options come from a generated file.
  const optionsFile = path.join(
    process.cwd(),
    'node_modules/.cache/linguella/options.mjs',
  );
  fs.mkdirSync(path.dirname(optionsFile), { recursive: true });
  fs.writeFileSync(
    optionsFile,
    `export const connection = ${JSON.stringify(connection ?? null)};\n`,
  );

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
        // Webpack reads `virtual:` as a URL scheme, before aliases apply.
        result.plugins.push(
          new context.webpack.NormalModuleReplacementPlugin(
            OPTIONS,
            optionsFile,
          ),
        );
        // Paraglide message ids are function names, which minifying mangles.
        // Next 14's minifier can't keep just the names.
        if (!context.dev) result.optimization.minimize = false;
      }
      return result;
    },
  };
}

module.exports = { withLinguella };
