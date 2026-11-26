import type { Connection } from '../config';
import { isRecord, toError } from '../guards';
import { readStored, writeStored } from '../storage';
import { createStore, type Store } from '../store';
import {
  fetchFiles,
  RequestError,
  submitDrafts,
  type Files,
  type SavedDrafts,
} from './project';
import type { SessionApi } from './session';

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
  saved: SavedDrafts;
  loadError: Error | null;
  selected: Selection | null;
  drafts: Drafts;
  submitting: boolean;
  submitError: Error | null;
  submitted: boolean;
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
  /** Saves the drafts; `push` also pushes them to the provider right away. */
  submit: (push: boolean) => void;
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
    saved: {},
    loadError: null,
    selected: null,
    drafts: readStored('sessionStorage', storageKey, NO_DRAFTS, isDrafts),
    submitting: false,
    submitError: null,
    submitted: false,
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

  const submit = async (push: boolean) => {
    const { files, saved, drafts, submitting } = store.get();
    if (files === null || submitting) return;
    // Before any await, so a second click can't submit again.
    update({ submitting: true, submitError: null, submitted: false });
    let token: string | null = null;
    try {
      token = await session.getAccessToken();
      if (token === null) return;
      // Every draft in one submit, so a push is one pull request. Drafts for
      // a locale whose file didn't load can't be checked, so they stay.
      const sent = Object.fromEntries(
        Object.keys(files)
          .filter((locale) => locale in saved || locale in drafts)
          .map((locale) => [
            locale,
            {
              messages: { ...saved[locale]?.messages, ...drafts[locale] },
              version: saved[locale]?.version ?? null,
            },
          ]),
      );
      await submitDrafts(connection, token, sent, push);
      const merged = Object.fromEntries(
        Object.entries(files).map(([locale, keys]) => [
          locale,
          { ...keys, ...drafts[locale] },
        ]),
      );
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
      if (token === null) {
        update({ submitError: toError(error) });
        return;
      }
      // Someone else saved first, or a failed push already saved the drafts
      // at a new version; load that and keep the drafts on top.
      const conflict = error instanceof RequestError && error.status === 409;
      try {
        update({
          ...(await fetchFiles(connection, token)),
          submitError: conflict
            ? new Error(
                'Someone else saved in the meantime. Their changes are loaded now. Check your edits and save again.',
              )
            : toError(error),
        });
      } catch (reloadError) {
        update({ submitError: toError(conflict ? reloadError : error) });
      }
    } finally {
      update({ submitting: false });
    }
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
    submit: (push) => void submit(push),
  };
}
