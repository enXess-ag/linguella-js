import { createStore } from './store';
import type {
  AnyMessage,
  LinguellaConfig,
  MessageArgs,
  MessageData,
  TranslateFn,
} from './types';

export interface Snapshot {
  locale: string;
}

/**
 * What every framework package needs: the config, the current locale and `t`.
 * They provide it through their own DI and re-render on `subscribe`. Inline
 * editing extends it, so builds without it ship only this.
 */
export interface Linguella<S extends Snapshot = Snapshot> {
  config: LinguellaConfig;
  getSnapshot: () => S;
  subscribe: (listener: () => void) => () => void;
  setLocale: (locale: string) => Promise<void>;
  t: TranslateFn;
}

function translate<F extends AnyMessage>(
  message: F,
  ...args: MessageArgs<MessageData<F>>
): string;
function translate(message: AnyMessage, ...args: unknown[]): string {
  return message(...args);
}

const t: TranslateFn = translate;

export function createPlainRuntime(config: LinguellaConfig): Linguella {
  const store = createStore<Snapshot>({ locale: config.getLocale() });

  return {
    config,
    getSnapshot: store.get,
    subscribe: store.subscribe,
    async setLocale(locale) {
      await config.setLocale(locale);
      store.set({ locale: config.getLocale() });
    },
    t,
  };
}

/** Builds the runtime; `#runtime` picks the plain or the inline one. */
export type RuntimeFactory = (config: LinguellaConfig) => Linguella;
