import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { EditorApi } from './editor';
import { echo, loadedEditor, respond, SAVED, serve } from './editor.fixtures';

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

const translated = (editor: EditorApi) =>
  vi.waitFor(() => expect(editor.store.get().translating).toBe(false));

describe('translate', () => {
  it('fills only the empty locales, from English, as marked drafts', async () => {
    const asked: unknown[] = [];
    serve(SAVED, {
      translated: (requests) => {
        asked.push(requests);
        return echo(requests);
      },
    });
    const editor = await loadedEditor();

    editor.translate(['hi', 'bye']);
    await vi.waitFor(() => expect(asked).toHaveLength(1));
    await translated(editor);

    expect(asked).toEqual([
      { bye: { lang: 'en', source: 'Bye', targets: ['de'] } },
    ]);
    const { drafts, machine, translateError } = editor.store.get();
    expect(drafts).toEqual({ de: { bye: 'de: Bye' } });
    expect(machine).toEqual(drafts);
    expect(translateError).toBeNull();
  });

  it('keeps what was typed while it translated', async () => {
    let answer: (() => void) | undefined;
    serve(SAVED, {
      translated: (requests) =>
        new Promise((resolve) => {
          answer = () => resolve(echo(requests));
        }),
    });
    const editor = await loadedEditor();

    editor.translate(['bye']);
    await vi.waitFor(() => expect(editor.store.get().translating).toBe(true));
    editor.setDraft('de', 'bye', 'Tschüss');
    answer?.();
    await translated(editor);

    expect(editor.store.get().drafts).toEqual({ de: { bye: 'Tschüss' } });
  });

  it('reports failed keys and an exhausted plan', async () => {
    serve(SAVED, {
      translated: () =>
        Promise.resolve(respond(200, { bye: { kind: 'err', data: 'nope' } })),
    });
    const failing = await loadedEditor();
    failing.translate(['bye']);
    await vi.waitFor(() =>
      expect(failing.store.get().translateError?.message).toBe(
        '1 text could not be translated.',
      ),
    );

    serve(SAVED);
    const broke = await loadedEditor();
    broke.translate(['bye']);
    await vi.waitFor(() =>
      expect(broke.store.get().translateError?.message).toBe(
        'Not enough AI translation characters left on your plan.',
      ),
    );
    expect(broke.store.get().drafts).toEqual({});
  });
});
