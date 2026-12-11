import type { Connection } from '../config';
import { isRecord, toError } from '../guards';
import { readStored, writeStored } from '../storage';
import { createStore, type Store } from '../store';
import {
  completeLoginInPopup,
  login,
  refreshSession,
  type Session,
} from './oauth';
import { RequestError } from './project';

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
  /**
   * Refreshed when needed; null when signed out. Rejects when a refresh fails
   * for another reason than a rejected refresh token, keeping the session.
   */
  getAccessToken: () => Promise<string | null>;
}

function isSession(value: unknown): value is Session {
  return (
    isRecord(value) &&
    typeof value['accessToken'] === 'string' &&
    typeof value['refreshToken'] === 'string' &&
    typeof value['expiresAt'] === 'number' &&
    typeof value['name'] === 'string' &&
    typeof value['scope'] === 'string' &&
    typeof value['user'] === 'string'
  );
}

export function createSession(connection: Connection): SessionApi {
  // In the sign-in popup: hand the result to the opener and go away.
  if (completeLoginInPopup()) window.close();

  const storageKey = `linguella:session:${connection.clientId}`;
  const store = createStore<SessionState>({
    session: readStored('sessionStorage', storageKey, null, isSession),
    pending: false,
    error: null,
  });
  let refreshing: Promise<Session> | null = null;

  const setSession = (session: Session | null) => {
    store.set((current) => ({ ...current, session }));
    writeStored('sessionStorage', storageKey, session ?? undefined);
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
      refreshing ??= refreshSession(connection, current).finally(() => {
        refreshing = null;
      });
      // Unless signed out or in again in the meantime.
      const replace = (next: Session | null) => {
        if (store.get().session === current) setSession(next);
      };
      try {
        replace(await refreshing);
      } catch (error) {
        // Only a rejected refresh token ends the session; network errors and
        // outages keep it for the next try.
        const rejected =
          error instanceof RequestError &&
          (error.status === 400 || error.status === 401);
        if (!rejected) throw error;
        replace(null);
      }
      return store.get().session?.accessToken ?? null;
    },
  };
}
