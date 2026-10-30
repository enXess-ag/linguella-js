/**
 * A value that tells its listeners when it changes. Follows the contract of
 * React's `useSyncExternalStore`, so every framework can wrap it in its own
 * reactivity: Vue `shallowRef`, Svelte `createSubscriber`, Solid `from()`.
 */
export interface Store<T> {
  get: () => T;
  set: (next: T | ((current: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
}

/**
 * Whether `set` got an updater. Don't store functions in a store: they'd be
 * called as updaters.
 */
function isUpdater<T>(
  next: T | ((current: T) => T),
): next is (current: T) => T {
  return typeof next === 'function';
}

export function createStore<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();

  return {
    get: () => value,
    set(next) {
      const resolved = isUpdater(next) ? next(value) : next;
      if (Object.is(resolved, value)) return;
      value = resolved;
      for (const listener of Array.from(listeners)) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
