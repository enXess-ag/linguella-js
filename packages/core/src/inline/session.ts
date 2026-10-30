import { completeLoginInPopup, login, refreshSession } from './oauth';
import type { Connection, Session } from './oauth';
import { isRecord, toError } from '../guards';
import { createStore } from '../store';
import type { Store } from '../store';

const EXPIRY_MARGIN_MS = 30_000;

export interface SessionState {
  session: Session | null;
  pending: boolean;
  error: Error | null;
}

export interface SessionApi {
  store: Store<SessionState>;
  login: () => void;
  logout: () => void;
  /** Refreshed when needed; null when signed out. */
  getAccessToken: () => Promise<string | null>;
}

function storageKey(connection: Connection): string {
  return `linguella:session:${connection.clientId}`;
}

function readSession(connection: Connection): Session | null {
  try {
    const stored = sessionStorage.getItem(storageKey(connection));
    if (stored === null) return null;
    const parsed: unknown = JSON.parse(stored);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isSession(value: unknown): value is Session {
  return (
    isRecord(value) &&
    typeof value['accessToken'] === 'string' &&
    typeof value['refreshToken'] === 'string' &&
    typeof value['expiresAt'] === 'number' &&
    typeof value['name'] === 'string' &&
    typeof value['scope'] === 'string'
  );
}

function writeSession(connection: Connection, session: Session | null): void {
  try {
    if (session) {
      sessionStorage.setItem(storageKey(connection), JSON.stringify(session));
    } else {
      sessionStorage.removeItem(storageKey(connection));
    }
  } catch {}
}

export function createSession(connection: Connection): SessionApi {
  // In the sign-in popup: hand the result to the opener and go away.
  if (completeLoginInPopup()) window.close();

  const store = createStore<SessionState>({
    session: readSession(connection),
    pending: false,
    error: null,
  });
  let refreshing: Promise<Session | null> | null = null;

  const setSession = (session: Session | null) => {
    store.set((current) => ({ ...current, session }));
    writeSession(connection, session);
  };

  return {
    store,
    login() {
      store.set((current) => ({ ...current, pending: true, error: null }));
      void login(connection)
        .then(setSession)
        .catch((error: unknown) =>
          store.set((current) => ({ ...current, error: toError(error) })),
        )
        .finally(() =>
          store.set((current) => ({ ...current, pending: false })),
        );
    },
    logout: () => setSession(null),
    async getAccessToken() {
      const current = store.get().session;
      if (!current) return null;
      if (current.expiresAt - EXPIRY_MARGIN_MS > Date.now()) {
        return current.accessToken;
      }
      refreshing ??= refreshSession(connection, current).catch(() => null);
      const next = await refreshing;
      refreshing = null;
      setSession(next);
      return next?.accessToken ?? null;
    },
  };
}
