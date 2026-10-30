/** Narrows `unknown` (parsed JSON, message data) to something with fields. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** A thrown value as an `Error`, since anything can be thrown. */
export function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}
