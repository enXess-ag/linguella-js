export function readStored<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T = (value): value is T =>
    typeof value === typeof fallback,
): T {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '');
    return isValid(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
