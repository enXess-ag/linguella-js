import { createRuntime } from '#linguella-runtime';

import type { Linguella } from './runtime';
import type { Adapter, LinguellaConfig } from './types';

/**
 * Builds the runtime for an adapter. Call it once, at module level, and hand
 * `linguella` to your framework's provider.
 *
 * @example
 *   export const { m, linguella } = createLinguella(i18next<AppMessages>(i18n));
 */
export function createLinguella<M>(adapter: Adapter<M>): {
  m: M;
  linguella: Linguella;
};
/** For adapters without an `m` of their own, like Paraglide's. */
export function createLinguella(adapter: { config: LinguellaConfig }): {
  linguella: Linguella;
};
export function createLinguella(adapter: {
  messages?: unknown;
  config: LinguellaConfig;
}): { m?: unknown; linguella: Linguella } {
  const linguella = createRuntime(adapter.config);
  return 'messages' in adapter
    ? { m: adapter.messages, linguella }
    : { linguella };
}
