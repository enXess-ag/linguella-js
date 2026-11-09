import { createRuntime } from '#linguella-runtime';

import type { Linguella } from './runtime';
import type { Adapter } from './types';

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
} {
  return { m: adapter.messages, linguella: createRuntime(adapter.config) };
}
