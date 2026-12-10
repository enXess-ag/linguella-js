import { checkConnection, type Connection } from '@linguella/core/config';
import paraglideLoader from '@linguella/core/paraglide-loader';
import { defaultClientConditions, type Plugin } from 'vite';

export interface LinguellaOptions {
  /**
   * Builds with the inspector and editor overlay. Off, none of their code
   * ends up in the bundle.
   */
  inline?: boolean | undefined;
  /** The Linguella project to sign in to and edit; without it, inspect only. */
  connection?: Connection | undefined;
}

/** Picks the inline editing build of the `@linguella/*` packages. */
const CONDITION = 'linguella-inline';
const OPTIONS = 'virtual:linguella/options';
const RESOLVED_OPTIONS = `\0${OPTIONS}`;

export function linguella({
  inline = false,
  connection,
}: LinguellaOptions = {}): Plugin {
  if (inline && connection) checkConnection(connection);
  return {
    name: 'linguella',
    config: () =>
      inline
        ? {
            resolve: { conditions: [...defaultClientConditions, CONDITION] },
            optimizeDeps: {
              // The optimizer resolves `#linguella-mode`/`#linguella-runtime` without our condition and would
              // bundle the plain entries; served unbundled, Vite's resolver applies it.
              exclude: [
                '@linguella/core',
                '@linguella/react',
                '@linguella/overlay',
              ],
            },
          }
        : undefined,
    resolveId: (id) => (id === OPTIONS ? RESOLVED_OPTIONS : undefined),
    load: (id) =>
      id === RESOLVED_OPTIONS
        ? `export const connection = ${JSON.stringify(connection ?? null)};`
        : undefined,
    // Only inline editing reads the keys. The tags are side effects, so plain
    // builds skip them to keep unused messages tree-shakeable.
    transform(code, id) {
      const tagged =
        inline && paraglideLoader.PARAGLIDE_MESSAGE_FILE.test(id)
          ? paraglideLoader.tagParaglideMessages(code)
          : undefined;
      // Appended lines move no code, so the existing sourcemap still fits.
      return tagged === undefined ? undefined : { code: tagged, map: null };
    },
  };
}
