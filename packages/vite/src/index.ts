import { checkConnection, type Connection } from '@linguella/core/config';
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
  };
}
