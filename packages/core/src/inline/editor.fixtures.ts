import { expect, vi } from 'vitest';

import { isRecord } from '../guards';
import { createStore } from '../store';
import { createEditor, type EditorApi } from './editor';
import type { Session } from './oauth';
import type { SessionApi, SessionState } from './session';

export type Keys = Record<string, Record<string, string>>;

export const connection = {
  clientId: '0'.repeat(32) + '1'.repeat(32),
  url: 'https://linguella.test',
};
export const USER = 'ada';
export const session: Session = {
  accessToken: 'token',
  refreshToken: 'refresh',
  expiresAt: Date.now() + 60 * 60 * 1000,
  name: 'Ada',
  scope: 'draft:create draft:push:self',
  user: USER,
};

/** A draft as the Linguella API lists it. */
export interface ServedDraft {
  id: string;
  creator: string;
  created_at: string;
  changes: Record<
    string,
    { messages: Record<string, string>; metadata: Record<string, unknown> }
  >;
}

/** Changes as the API takes and lists them: messages with empty metadata. */
export const asSent = (changes: Keys): ServedDraft['changes'] =>
  Object.fromEntries(
    Object.entries(changes).map(([locale, messages]) => [
      locale,
      { messages, metadata: {} },
    ]),
  );

const respond = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

// The project the client id below stands for, as the Linguella API routes it.
const PROJECT =
  '/api/v1/orgs/00000000-0000-0000-0000-000000000000/projects/11111111-1111-1111-1111-111111111111';

/** A request the fake API took: which endpoint, with what body. */
export interface Sent {
  path: 'drafts' | ':push';
  body: unknown;
}

/** A fake Linguella project API: serves `saved` and `drafts`, records saves and pushes. */
export function serve(
  saved: Keys,
  {
    pushFails = false,
    broken = [],
    reloadFails = false,
    drafts = [],
  }: {
    /** Pushing answers 409, as when the branch changed meanwhile. */
    pushFails?: boolean;
    /** Locales whose file fails to load. */
    broken?: string[];
    /** Loading fails after a save. */
    reloadFails?: boolean;
    /** The project's drafts, not pushed yet. */
    drafts?: ServedDraft[];
  } = {},
): Sent[] {
  const sent: Sent[] = [];
  const pending = [...drafts];
  vi.stubGlobal(
    'fetch',
    vi.fn((input: URL, init?: RequestInit) => {
      if (init?.method !== 'POST') {
        if (input.pathname !== PROJECT) {
          return Promise.resolve(respond(404, {}));
        }
        if (reloadFails && sent.length > 0) {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
        const files = Object.fromEntries(
          Object.entries(saved).map(([locale, keys]) => [
            locale,
            broken.includes(locale)
              ? { kind: 'err', data: 'unreadable' }
              : { kind: 'ok', data: { messages: keys } },
          ]),
        );
        return Promise.resolve(
          respond(200, { catalog: { languages: files }, drafts: pending }),
        );
      }
      const path = input.pathname.slice(PROJECT.length + 1);
      if (path !== 'drafts' && path !== ':push') {
        return Promise.resolve(respond(404, {}));
      }
      const body: unknown = JSON.parse(
        typeof init.body === 'string' ? init.body : '',
      );
      sent.push({ path, body });
      if (path === ':push') {
        if (pushFails) return Promise.resolve(respond(409, {}));
        pending.length = 0;
        return Promise.resolve(respond(200, { reference: null }));
      }
      if (isRecord(body) && isRecord(body['changes'])) {
        pending.push({
          id: `new-${sent.length}`,
          creator: USER,
          created_at: new Date(
            Date.UTC(2026, 0, 1, 0, sent.length),
          ).toISOString(),
          // oxlint-disable-next-line typescript/consistent-type-assertions, typescript/no-unsafe-type-assertion -- what the editor sent, in the shape the API lists it
          changes: body['changes'] as ServedDraft['changes'],
        });
      }
      return Promise.resolve(respond(201, { reference: null }));
    }),
  );
  return sent;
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
