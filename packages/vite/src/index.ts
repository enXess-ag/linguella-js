import { defaultClientConditions, type Plugin } from 'vite';

export interface LinguellaOptions {
  /**
   * Builds with the inspector and editor overlay. Off, none of their code
   * ends up in the bundle.
   */
  inline?: boolean | undefined;
  /** The Linguella project to sign in to and edit; without it, inspect only. */
  connection?:
    | {
        /** From the project's settings on Linguella. */
        clientId: string;
        /** Where Linguella runs, e.g. `https://app.linguella.li`. */
        url: string;
      }
    | undefined;
}

/** Picks the inline editing build of the `@linguella/*` packages. */
const CONDITION = 'linguella-inline';
const OPTIONS = 'virtual:linguella/options';
const RESOLVED_OPTIONS = `\0${OPTIONS}`;

/** Fails the build on a mistyped connection, instead of a 404 when signing in. */
function checkConnection({ clientId, url }: { clientId: string; url: string }) {
  if (!/^[\da-f]{64}$/iu.test(clientId)) {
    throw new Error(
      `linguella: connection.clientId must be the 64-character client id from your project's settings on Linguella, got "${clientId}".`,
    );
  }
  if (!URL.canParse(url)) {
    throw new Error(`linguella: connection.url is not a URL: "${url}".`);
  }
}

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
