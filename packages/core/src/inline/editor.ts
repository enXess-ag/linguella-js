import type { Connection } from '../config';
import { isRecord, toError } from '../guards';
import { readStored, writeStored } from '../storage';
import { createStore, type Store } from '../store';
import {
  fetchFiles,
  machineTranslate,
  RequestError,
  submitFiles,
  type Duplicates,
  type Files,
} from './project';
import type { SessionApi } from './session';
import { chunkRequests, translationRequests, valueOf } from './translate';

/** Locale → key → edited value. */
export type Drafts = Record<string, Record<string, string>>;

interface Selection {
  key: string;
  /** The text it was opened from; the edit card sits next to it. */
  anchor: Element;
}

export interface EditorState {
  editing: boolean;
  files: Files | null;
  /** From the saved files, so edited cells may no longer match. */
  duplicates: Duplicates;
  loadError: Error | null;
  selected: Selection | null;
  drafts: Drafts;
  submitting: boolean;
  submitError: Error | null;
  submitted: boolean;
  translating: boolean;
  translateError: Error | null;
  /** Machine translations as they came in; a draft equal to one is unreviewed. */
  machine: Drafts;
}

export interface EditorApi {
  store: Store<EditorState>;
  /** Starts loading the files on sign-in. Safe to call more than once. */
  start: () => void;
  /** Loads the files again, e.g. after an error. */
  reload: () => void;
  setEditing: (editing: boolean) => void;
  select: (selection: Selection | null) => void;
  setDraft: (locale: string, key: string, value: string) => void;
  /** Drops the key's drafts, in one locale or all. */
  revert: (key: string, locale?: string) => void;
  discard: () => void;
  submit: () => void;
  /** Fills the keys' empty locales with machine translations, as drafts. */
  translate: (keys: Iterable<string>) => void;
}

const NO_DRAFTS: Drafts = {};

export function changeCount(drafts: Drafts): number {
  return Object.values(drafts).reduce(
    (count, edits) => count + Object.keys(edits).length,
    0,
  );
}

function isDrafts(value: unknown): value is Drafts {
  return (
    isRecord(value) &&
    Object.values(value).every(
      (edits) =>
        isRecord(edits) &&
        Object.values(edits).every((edit) => typeof edit === 'string'),
    )
  );
}

export function createEditor(
  connection: Connection,
  session: SessionApi,
): EditorApi {
  const storageKey = `linguella:drafts:${connection.clientId}`;
  const store = createStore<EditorState>({
    editing: false,
    files: null,
    duplicates: {},
    loadError: null,
    selected: null,
    drafts: readStored('sessionStorage', storageKey, NO_DRAFTS, isDrafts),
    submitting: false,
    submitError: null,
    submitted: false,
    translating: false,
    translateError: null,
    // shortcut: not stored, so the marks are gone after a reload; store it with the drafts if that matters.
    machine: NO_DRAFTS,
  });
  const update = (patch: Partial<EditorState>) =>
    store.set((current) => ({ ...current, ...patch }));
  const setDrafts = (change: (drafts: Drafts) => Drafts) => {
    const drafts = change(store.get().drafts);
    update({ drafts });
    writeStored(
      'sessionStorage',
      storageKey,
      Object.keys(drafts).length > 0 ? drafts : undefined,
    );
  };

  const load = async () => {
    try {
      const token = await session.getAccessToken();
      if (token !== null)
        update({ ...(await fetchFiles(connection, token)), loadError: null });
    } catch (error) {
      update({ loadError: toError(error) });
    }
  };

  // Loads the files on every sign-in. Not in here but in `start()`, because
  // frameworks may create the editor during render and throw it away.
  let signedIn = false;
  const onSession = () => {
    const now = Boolean(session.store.get().session);
    if (now && !signedIn) void load();
    signedIn = now;
  };
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    session.store.subscribe(onSession);
    onSession();
  };

  const submit = async () => {
    const { files, drafts, submitting } = store.get();
    if (files === null || submitting) return;
    // Before any await, so a second click can't submit again.
    update({ submitting: true, submitError: null, submitted: false });
    let token: string | null = null;
    try {
      token = await session.getAccessToken();
      if (token === null) return;
      // Every file in one submit, so each submit is one pull request. Drafts
      // for a locale whose file didn't load can't be merged, so they stay.
      const merged = Object.fromEntries(
        Object.entries(files).map(([locale, keys]) => [
          locale,
          { ...keys, ...drafts[locale] },
        ]),
      );
      await submitFiles(connection, token, merged);
      update({ files: merged, submitted: true });
      setDrafts((current) =>
        Object.fromEntries(
          Object.entries(current).filter(
            ([locale]) => !Object.hasOwn(merged, locale),
          ),
        ),
      );
      // With what others changed. If this fails, `merged` is what was saved.
      update(await fetchFiles(connection, token));
    } catch (error) {
      // Submitted; only the reload after it failed.
      if (store.get().submitted) return;
      if (
        token === null ||
        !(error instanceof RequestError && error.status === 409)
      ) {
        update({ submitError: toError(error) });
        return;
      }
      // Someone else submitted first; load their changes and keep the drafts on top.
      try {
        update({
          ...(await fetchFiles(connection, token)),
          submitError: new Error(
            'Someone else submitted in the meantime. Their changes are loaded now. Check your edits and submit again.',
          ),
        });
      } catch (reloadError) {
        update({ submitError: toError(reloadError) });
      }
    } finally {
      update({ submitting: false });
    }
  };

  const translate = async (keys: Iterable<string>) => {
    const { files, drafts, translating } = store.get();
    if (files === null || translating) return;
    update({ translating: true, translateError: null });
    try {
      const token = await session.getAccessToken();
      if (token === null) return;
      let failed = 0;
      // One after another: in parallel they'd hit the same Lambda timeout.
      for (const chunk of chunkRequests(
        translationRequests(files, drafts, keys),
      )) {
        // eslint-disable-next-line no-await-in-loop
        const result = await machineTranslate(connection, token, chunk);
        failed += result.failed;
        fill(result.translations);
      }
      if (failed > 0) {
        update({
          translateError: new Error(
            `${failed} ${failed === 1 ? 'text' : 'texts'} could not be translated.`,
          ),
        });
      }
    } catch (error) {
      update({ translateError: toError(error) });
    } finally {
      update({ translating: false });
    }
  };

  // Only where it's still empty: the user may have typed in the meantime.
  const fill = (translations: Files) => {
    const { files, drafts } = store.get();
    if (files === null) return;
    const machine = { ...store.get().machine };
    setDrafts((current) => {
      const next = { ...current };
      for (const [locale, keys] of Object.entries(translations)) {
        for (const [key, text] of Object.entries(keys)) {
          const value = valueOf(files, drafts, locale, key);
          if (
            typeof text !== 'string' ||
            (value !== undefined && value !== '')
          ) {
            continue;
          }
          next[locale] = { ...next[locale], [key]: text };
          machine[locale] = { ...machine[locale], [key]: text };
        }
      }
      return next;
    });
    update({ machine, submitted: false });
  };

  return {
    store,
    start,
    reload: () => void load(),
    setEditing: (editing) => update({ editing }),
    select: (selected) => update({ selected }),
    setDraft(locale, key, value) {
      update({ submitted: false });
      const saved = store.get().files?.[locale]?.[key] ?? '';
      setDrafts((current) => {
        const edits = { ...current[locale] };
        if (value === saved) delete edits[key];
        else edits[key] = value;
        const next = { ...current, [locale]: edits };
        if (Object.keys(edits).length === 0) delete next[locale];
        return next;
      });
    },
    revert(key, locale) {
      setDrafts((current) => {
        const next: Drafts = {};
        for (const [draftLocale, edits] of Object.entries(current)) {
          const { [key]: _, ...rest } = edits;
          const kept =
            locale !== undefined && draftLocale !== locale ? edits : rest;
          if (Object.keys(kept).length > 0) next[draftLocale] = kept;
        }
        return next;
      });
    },
    discard: () => setDrafts(() => NO_DRAFTS),
    submit: () => void submit(),
    translate: (keys) => void translate(keys),
  };
}
