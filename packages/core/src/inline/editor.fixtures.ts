import { expect, vi } from 'vitest';

import { createStore } from '../store';
import { createEditor, type EditorApi } from './editor';
import type { Session } from './oauth';
import type { SessionApi, SessionState } from './session';

export type Keys = Record<string, Record<string, string>>;

export const connection = {
  clientId: '0'.repeat(32) + '1'.repeat(32),
  url: 'https://linguella.test',
};
export const session: Session = {
  accessToken: 'token',
  refreshToken: 'refresh',
  expiresAt: Date.now() + 60 * 60 * 1000,
  name: 'Ada',
  scope: 'catalog:write',
};

const respond = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

// The project the client id below stands for, as the Linguella API routes it.
const PROJECT =
  '/api/v1/orgs/00000000-0000-0000-0000-000000000000/projects/11111111-1111-1111-1111-111111111111';

/** A fake Linguella project API: serves `saved`, records submits. */
export function serve(
  saved: Keys,
  {
    conflict = false,
    broken = [],
    reloadFails = false,
    drafts = {},
  }: {
    conflict?: boolean;
    /** Locales whose file fails to load. */
    broken?: string[];
    /** Loading fails after a submit. */
    reloadFails?: boolean;
    /** Locale → the draft saved at Linguella. */
    drafts?: Record<
      string,
      { messages: Record<string, string>; version: string }
    >;
  } = {},
): unknown[] {
  const submits: unknown[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((input: URL, init?: RequestInit) => {
      const post = init?.method === 'POST';
      if (input.pathname !== (post ? `${PROJECT}/catalog` : PROJECT)) {
        return Promise.resolve(respond(404, {}));
      }
      if (!post) {
        if (reloadFails && submits.length > 0) {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
        const files = Object.fromEntries(
          Object.entries(saved).map(([locale, keys]) => [
            locale,
            broken.includes(locale)
              ? { kind: 'err', data: 'unreadable' }
              : {
                  kind: 'ok',
                  data: { messages: keys, draft: drafts[locale] ?? null },
                },
          ]),
        );
        return Promise.resolve(respond(200, { catalog: { languages: files } }));
      }
      if (conflict) return Promise.resolve(respond(409, {}));
      submits.push(JSON.parse(typeof init.body === 'string' ? init.body : ''));
      return Promise.resolve(respond(201, { reference: null }));
    }),
  );
  return submits;
}

export function fakeSession(
  getAccessToken: () => Promise<string | null> = () => Promise.resolve('token'),
): SessionApi {
  return {
    store: createStore<SessionState>({ session, pending: false, error: null }),
    login: () => {},
    logout: () => {},
    getAccessToken,
  };
}

export async function loadedEditor(api = fakeSession()): Promise<EditorApi> {
  const editor = createEditor(connection, api);
  editor.start();
  await vi.waitFor(() => expect(editor.store.get().files).not.toBeNull());
  return editor;
}

export const settled = (editor: EditorApi): Promise<void> =>
  vi.waitFor(() => {
    const { submitting, submitted, submitError } = editor.store.get();
    expect(submitting).toBe(false);
    expect(submitted || submitError !== null).toBe(true);
  });

export const SAVED: Keys = {
  en: { hi: 'Hi', bye: 'Bye' },
  de: { hi: 'Hallo' },
};
