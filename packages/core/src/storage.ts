type Area = 'localStorage' | 'sessionStorage';

/** The JSON at `key`, or `fallback` when it's missing, invalid or storage is blocked. */
export function readStored<T>(
  area: Area,
  key: string,
  fallback: T,
  isValid = (value: unknown): value is T => typeof value === typeof fallback,
): T {
  try {
    const stored = globalThis[area].getItem(key);
    if (stored !== null) {
      const value: unknown = JSON.parse(stored);
      if (isValid(value)) return value;
    }
  } catch {}
  return fallback;
}

/** Stores `value` as JSON at `key`, or removes it when `undefined`. */
export function writeStored(area: Area, key: string, value: unknown): void {
  try {
    if (value === undefined) globalThis[area].removeItem(key);
    else globalThis[area].setItem(key, JSON.stringify(value));
  } catch {}
}
