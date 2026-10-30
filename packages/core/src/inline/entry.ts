import { connection } from 'virtual:linguella/options';

import type { RuntimeFactory } from '../runtime';
import { createInlineLinguella } from './runtime';

export const createRuntime: RuntimeFactory = (config) =>
  createInlineLinguella(config, { connection: connection ?? undefined });
