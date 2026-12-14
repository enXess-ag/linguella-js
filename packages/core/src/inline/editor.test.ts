import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { custom } from '../adapters/custom';
import { createEditor } from './editor';
import {
  asSent,
  connection,
  fakeSession,
  loadedEditor,
  SAVED,
  serve,
  session,
  settled,
  USER,
  type Keys,
  type ServedDraft,
} from './editor.fixtures';
import { createInlineLinguella } from './runtime';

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

/** A draft as the API lists it, created `minute` minutes into 2025. */
const draft = (
  id: string,
  creator: string,
  minute: number,
  changes: Keys,
): ServedDraft => ({
  id,
  creator,
  created_at: new Date(Date.UTC(2025, 0, 1, 0, minute)).toISOString(),
  changes: asSent(changes),
});

describe('submit', () => {
  it('submits once when clicked twice while the token refreshes', async () => {
    const sent = serve(SAVED);
    const editor = await loadedEditor(
      fakeSession(
        () =>
          new Promise((resolve) => {
            setTimeout(resolve, 20, 'token');
          }),
      ),
    );
    editor.setDraft('en', 'hi', 'Hey');

    editor.submit(false);
    editor.submit(false);
    await settled(editor);

    expect(sent).toHaveLength(1);
  });

  it('saves only the edits as one draft, then clears them', async () => {
    const sent = serve(SAVED);
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');
    editor.setDraft('de', 'bye', 'Tschüss');

    editor.submit(false);
    await settled(editor);

    expect(sent).toEqual([
      {
        path: 'drafts',
        body: {
          immediate_push: false,
          changes: asSent({ en: { hi: 'Hey' }, de: { bye: 'Tschüss' } }),
        },
      },
    ]);
    expect(editor.store.get()).toMatchObject({
      drafts: {},
      submitted: true,
      files: {
        en: { hi: 'Hey', bye: 'Bye' },
        de: { hi: 'Hallo', bye: 'Tschüss' },
      },
      pending: [{ id: 'new-1', locales: ['en', 'de'] }],
    });
  });

  it("keeps drafts for a locale whose file didn't load", async () => {
    sessionStorage.setItem(
      `linguella:drafts:${connection.clientId}`,
      JSON.stringify({ en: { hi: 'Hey' }, de: { hi: 'Servus' } }),
    );
    const sent = serve(SAVED, { broken: ['de'] });
    const editor = await loadedEditor();

    editor.submit(false);
    await settled(editor);

    expect(sent.map(({ body }) => body)).toEqual([
      { immediate_push: false, changes: asSent({ en: { hi: 'Hey' } }) },
    ]);
    expect(editor.store.get().drafts).toEqual({ de: { hi: 'Servus' } });
  });

  it('counts as submitted when only the reload after it fails', async () => {
    const sent = serve(SAVED, { reloadFails: true });
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');

    editor.submit(false);
    await settled(editor);

    expect(sent).toHaveLength(1);
    expect(editor.store.get()).toMatchObject({
      submitted: true,
      submitError: null,
      drafts: {},
      files: { en: { hi: 'Hey', bye: 'Bye' }, de: { hi: 'Hallo' } },
    });
  });

  it("shows the user's own saved drafts, oldest first, but not other people's", async () => {
    serve(SAVED, {
      drafts: [
        draft('later', USER, 2, { en: { hi: 'Hey there' } }),
        draft('earlier', USER, 1, { en: { hi: 'Hey', bye: 'See ya' } }),
        draft('theirs', 'grace', 3, {
          en: { bye: 'Ciao' },
          de: { hi: 'Moin' },
        }),
      ],
    });
    const editor = await loadedEditor();

    expect(editor.store.get()).toMatchObject({
      files: { en: { hi: 'Hey there', bye: 'See ya' }, de: { hi: 'Hallo' } },
      pending: [
        { id: 'earlier', locales: ['en'] },
        { id: 'later', locales: ['en'] },
      ],
    });
  });

  it("saves, then pushes all of the user's drafts as one change", async () => {
    const sent = serve(SAVED, {
      drafts: [
        draft('mine', USER, 1, { de: { hi: 'Servus' } }),
        draft('theirs', 'grace', 2, { en: { bye: 'Ciao' } }),
      ],
    });
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');

    editor.submit(true);
    await settled(editor);

    expect(sent).toEqual([
      {
        path: 'drafts',
        body: { immediate_push: false, changes: asSent({ en: { hi: 'Hey' } }) },
      },
      { path: ':push', body: { drafts: ['mine', 'new-1'] } },
    ]);
    expect(editor.store.get()).toMatchObject({
      pending: [],
      submitError: null,
    });
  });

  it('pushes saved drafts with no edits on top', async () => {
    const sent = serve(SAVED, {
      drafts: [draft('mine', USER, 1, { en: { hi: 'Hey' } })],
    });
    const editor = await loadedEditor();

    editor.submit(true);
    await settled(editor);

    expect(sent).toEqual([{ path: ':push', body: { drafts: ['mine'] } }]);
  });

  it('keeps the saved draft pending when the push fails', async () => {
    serve(SAVED, { pushFails: true });
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');

    editor.submit(true);
    await settled(editor);
    await vi.waitFor(() =>
      expect(editor.store.get().pending).toEqual([
        { id: 'new-1', locales: ['en'] },
      ]),
    );

    expect(editor.store.get()).toMatchObject({ submitted: true, drafts: {} });
    expect(editor.store.get().submitError).toBeInstanceOf(Error);
  });

  it('reports a failing token refresh instead of submitting', async () => {
    const sent = serve(SAVED);
    let fail = false;
    const editor = await loadedEditor(
      fakeSession(() =>
        fail ? Promise.reject(new Error('offline')) : Promise.resolve('token'),
      ),
    );
    editor.setDraft('en', 'hi', 'Hey');
    fail = true;

    editor.submit(false);
    await settled(editor);

    expect(editor.store.get().submitError?.message).toBe('offline');
    expect(sent).toEqual([]);
    expect(editor.store.get().drafts).toEqual({ en: { hi: 'Hey' } });
  });
});

describe('inline runtime', () => {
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
    const runtime = createInlineLinguella(config, connection);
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
