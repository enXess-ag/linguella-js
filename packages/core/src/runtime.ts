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

/** `t()` without inline editing: the message as the app was built with it. */
export const plainT: TranslateFn = translate;

export function createPlainRuntime(config: LinguellaConfig): Linguella {
  const store = createStore<Snapshot>({ locale: config.getLocale() });
  const sync = () =>
    store.set((current) =>
      current.locale === config.getLocale()
        ? current
        : { locale: config.getLocale() },
    );
  config.subscribeLocale?.(sync);

  return {
    config,
    getSnapshot: store.get,
    subscribe: store.subscribe,
    async setLocale(locale) {
      await config.setLocale(locale);
      sync();
    },
    t: plainT,
  };
}

/** Builds the runtime; `#linguella-runtime` picks the plain or the inline one. */
export type RuntimeFactory = (config: LinguellaConfig) => Linguella;
