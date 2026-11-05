import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { custom } from '../adapters/custom';
import { createStore } from '../store';
import { createEditor } from './editor';
import type { Session } from './oauth';
import type { SessionApi, SessionState } from './session';
import { createInlineLinguella } from './runtime';

type Keys = Record<string, Record<string, string>>;

const connection = {
  clientId: '0'.repeat(32) + '1'.repeat(32),
  url: 'https://linguella.test',
};
const session: Session = {
  accessToken: 'token',
  refreshToken: 'refresh',
  expiresAt: Date.now() + 60 * 60 * 1000,
  name: 'Ada',
  scope: 'translations:write',
};

const respond = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

/** A fake Linguella project API: serves `saved`, records submits. */
function serve(
  saved: Keys,
  {
    conflict = false,
    broken = [],
    reloadFails = false,
  }: {
    conflict?: boolean;
    /** Locales whose file fails to load. */
    broken?: string[];
    /** Loading fails after a submit. */
    reloadFails?: boolean;
  } = {},
): unknown[] {
  const submits: unknown[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((_input: URL, init?: RequestInit) => {
      if (init?.method !== 'POST') {
        if (reloadFails && submits.length > 0) {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
        const files = Object.fromEntries(
          Object.entries(saved).map(([locale, keys]) => [
            locale,
            broken.includes(locale)
              ? { kind: 'err', data: 'unreadable' }
              : { kind: 'ok', data: { keys } },
          ]),
        );
        return Promise.resolve(respond(200, { files }));
      }
      if (conflict) return Promise.resolve(respond(409, {}));
      submits.push(JSON.parse(typeof init.body === 'string' ? init.body : ''));
      return Promise.resolve(respond(200, {}));
    }),
  );
  return submits;
}

function fakeSession(
  getAccessToken: () => Promise<string | null> = () => Promise.resolve('token'),
): SessionApi {
  return {
    store: createStore<SessionState>({ session, pending: false, error: null }),
    login: () => {},
    logout: () => {},
    getAccessToken,
  };
}

async function loadedEditor(api = fakeSession()) {
  const editor = createEditor(connection, api);
  editor.start();
  await vi.waitFor(() => expect(editor.store.get().files).not.toBeNull());
  return editor;
}

const settled = (editor: ReturnType<typeof createEditor>) =>
  vi.waitFor(() => {
    const { submitting, submitted, submitError } = editor.store.get();
    expect(submitting).toBe(false);
    expect(submitted || submitError !== null).toBe(true);
  });

const SAVED: Keys = { en: { hi: 'Hi', bye: 'Bye' }, de: { hi: 'Hallo' } };

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('drafts', () => {
  it('drops a draft that matches the saved text', async () => {
    serve(SAVED);
    const editor = await loadedEditor();

    editor.setDraft('en', 'hi', 'Hey');
    expect(editor.store.get().drafts).toEqual({ en: { hi: 'Hey' } });
    editor.setDraft('en', 'hi', 'Hi');
    expect(editor.store.get().drafts).toEqual({});
  });

  it('reverts a key in one locale or all', async () => {
    serve(SAVED);
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');
    editor.setDraft('de', 'hi', 'Servus');
    editor.setDraft('en', 'bye', 'Ciao');

    editor.revert('hi', 'de');
    expect(editor.store.get().drafts).toEqual({
      en: { hi: 'Hey', bye: 'Ciao' },
    });
    editor.revert('hi');
    expect(editor.store.get().drafts).toEqual({ en: { bye: 'Ciao' } });
  });

  it('survives a reload through sessionStorage', async () => {
    serve(SAVED);
    const first = await loadedEditor();
    first.setDraft('en', 'hi', 'Hey');

    const second = createEditor(connection, fakeSession());
    expect(second.store.get().drafts).toEqual({ en: { hi: 'Hey' } });
  });
});

describe('submit', () => {
  it('submits once when clicked twice while the token refreshes', async () => {
    const submits = serve(SAVED);
    const editor = await loadedEditor(
      fakeSession(
        () =>
          new Promise((resolve) => {
            setTimeout(resolve, 20, 'token');
          }),
      ),
    );
    editor.setDraft('en', 'hi', 'Hey');

    editor.submit();
    editor.submit();
    await settled(editor);

    expect(submits).toHaveLength(1);
  });

  it("keeps drafts for a locale whose file didn't load", async () => {
    sessionStorage.setItem(
      `linguella:drafts:${connection.clientId}`,
      JSON.stringify({ en: { hi: 'Hey' }, de: { hi: 'Servus' } }),
    );
    const submits = serve(SAVED, { broken: ['de'] });
    const editor = await loadedEditor();

    editor.submit();
    await settled(editor);

    expect(submits).toEqual([{ en: { keys: { hi: 'Hey', bye: 'Bye' } } }]);
    expect(editor.store.get().drafts).toEqual({ de: { hi: 'Servus' } });
  });

  it('counts as submitted when only the reload after it fails', async () => {
    const submits = serve(SAVED, { reloadFails: true });
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');

    editor.submit();
    await settled(editor);

    expect(submits).toHaveLength(1);
    expect(editor.store.get()).toMatchObject({
      submitted: true,
      submitError: null,
      drafts: {},
      files: { en: { hi: 'Hey', bye: 'Bye' }, de: { hi: 'Hallo' } },
    });
  });

  it('sends every file with the drafts merged in, then clears them', async () => {
    const submits = serve(SAVED);
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');
    editor.setDraft('de', 'bye', 'Tschüss');

    editor.submit();
    await settled(editor);

    expect(submits).toEqual([
      {
        en: { keys: { hi: 'Hey', bye: 'Bye' } },
        de: { keys: { hi: 'Hallo', bye: 'Tschüss' } },
      },
    ]);
    expect(editor.store.get().drafts).toEqual({});
    expect(editor.store.get().submitted).toBe(true);
  });

  it('keeps the drafts when someone else submitted first', async () => {
    serve(SAVED, { conflict: true });
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');

    editor.submit();
    await settled(editor);

    expect(editor.store.get().submitError?.message).toMatch(/someone else/iu);
    expect(editor.store.get().drafts).toEqual({ en: { hi: 'Hey' } });
  });

  it('reports a failing token refresh instead of submitting', async () => {
    const submits = serve(SAVED);
    let fail = false;
    const editor = await loadedEditor(
      fakeSession(() =>
        fail ? Promise.reject(new Error('offline')) : Promise.resolve('token'),
      ),
    );
    editor.setDraft('en', 'hi', 'Hey');
    fail = true;

    editor.submit();
    await settled(editor);

    expect(editor.store.get().submitError?.message).toBe('offline');
    expect(submits).toEqual([]);
    expect(editor.store.get().drafts).toEqual({ en: { hi: 'Hey' } });
  });
});

describe('inline runtime', () => {
  it('remembers the latest texts of t() per message, boundedly', () => {
    const { messages: m, config } = custom<{ count: { n: number } }>({
      translate: (_id, data) => `n ${data.n}`,
      locales: ['en'],
      getLocale: () => 'en',
      setLocale: () => {},
    });
    const runtime = createInlineLinguella(config);
    for (let n = 0; n < 100; n += 1) runtime.t(m.count, { n });

    expect([...runtime.entriesForText('n 99').keys()]).toEqual(['count']);
    expect(runtime.entriesForText('n 0').size).toBe(0);
  });

  it('shows the draft, else the saved text, else the built one', async () => {
    serve({ en: { saved: 'Saved', drafted: 'Saved too' } });
    sessionStorage.setItem(
      `linguella:session:${connection.clientId}`,
      JSON.stringify(session),
    );
    const { messages: m, config } = custom<{
      built: undefined;
      saved: undefined;
      drafted: undefined;
    }>({
      translate: (id) => `built ${id}`,
      locales: ['en'],
      getLocale: () => 'en',
      setLocale: () => {},
    });
    const runtime = createInlineLinguella(config, { connection });
    runtime.subscribe(() => {});
    await vi.waitFor(() =>
      expect(runtime.getSnapshot().editor?.files).not.toBeNull(),
    );
    runtime.editor?.setDraft('en', 'drafted', 'Draft');

    expect(runtime.t(m.built)).toBe('built built');
    expect(runtime.textOf(m.saved, undefined)).toEqual({
      text: 'Saved',
      edited: false,
    });
    expect(runtime.textOf(m.drafted, undefined)).toEqual({
      text: 'Draft',
      edited: true,
    });
    runtime.setShowKeys(true);
    expect(runtime.t(m.saved)).toBe('saved');
    runtime.setShowKeys(false);

    // Signed out, the app's own texts; the drafts are kept for later.
    runtime.session?.logout();
    expect(runtime.t(m.drafted)).toBe('built drafted');
    expect(runtime.t(m.saved)).toBe('built saved');
    expect(runtime.editor?.store.get().drafts).toEqual({
      en: { drafted: 'Draft' },
    });
  });
});
