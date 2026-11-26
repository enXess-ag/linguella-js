import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { custom } from '../adapters/custom';
import { createEditor } from './editor';
import {
  connection,
  fakeSession,
  loadedEditor,
  SAVED,
  serve,
  session,
  settled,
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

    editor.submit(false);
    editor.submit(false);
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

    editor.submit(false);
    await settled(editor);

    expect(submits).toEqual([
      {
        immediate_push: false,
        drafts: { en: { messages: { hi: 'Hey' }, version: null } },
      },
    ]);
    expect(editor.store.get().drafts).toEqual({ de: { hi: 'Servus' } });
  });

  it('counts as submitted when only the reload after it fails', async () => {
    const submits = serve(SAVED, { reloadFails: true });
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');

    editor.submit(false);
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

    editor.submit(true);
    await settled(editor);

    expect(submits).toEqual([
      {
        immediate_push: true,
        drafts: {
          en: { messages: { hi: 'Hey' }, version: null },
          de: { messages: { bye: 'Tschüss' }, version: null },
        },
      },
    ]);
    expect(editor.store.get().drafts).toEqual({});
    expect(editor.store.get().submitted).toBe(true);
  });

  it('sends a saved draft whole, with its version and the edits on top', async () => {
    const submits = serve(SAVED, {
      drafts: { en: { messages: { hi: 'Hey', bye: 'See ya' }, version: 'v1' } },
    });
    const editor = await loadedEditor();
    expect(editor.store.get().files?.['en']).toEqual({
      hi: 'Hey',
      bye: 'See ya',
    });
    editor.setDraft('en', 'bye', 'Ciao');

    editor.submit(false);
    await settled(editor);

    expect(submits).toEqual([
      {
        immediate_push: false,
        drafts: { en: { messages: { hi: 'Hey', bye: 'Ciao' }, version: 'v1' } },
      },
    ]);
  });

  it('pushes a saved draft with no edits on top', async () => {
    const submits = serve(SAVED, {
      drafts: { en: { messages: { hi: 'Hey' }, version: 'v1' } },
    });
    const editor = await loadedEditor();

    editor.submit(true);
    await settled(editor);

    expect(submits).toEqual([
      {
        immediate_push: true,
        drafts: { en: { messages: { hi: 'Hey' }, version: 'v1' } },
      },
    ]);
  });

  it('keeps the drafts when someone else submitted first', async () => {
    serve(SAVED, { conflict: true });
    const editor = await loadedEditor();
    editor.setDraft('en', 'hi', 'Hey');

    editor.submit(false);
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

    editor.submit(false);
    await settled(editor);

    expect(editor.store.get().submitError?.message).toBe('offline');
    expect(submits).toEqual([]);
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
