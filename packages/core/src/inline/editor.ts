import type { Connection } from '../config';
import { isRecord, toError } from '../guards';
import { readStored, writeStored } from '../storage';
import { createStore, type Store } from '../store';
import {
  createDraft,
  fetchFiles,
  pushDrafts,
  type Files,
  type PendingDraft,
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
  /** The user's drafts saved at Linguella, not pushed yet. */
  pending: PendingDraft[];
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
  /** Saves the drafts; `push` then pushes all of the user's saved drafts. */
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
    pending: [],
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

  const fetchOwn = (token: string) =>
    fetchFiles(connection, token, session.store.get().session?.user ?? '');

  const load = async () => {
    try {
      const token = await session.getAccessToken();
      if (token !== null)
        update({ ...(await fetchOwn(token)), loadError: null });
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
    const { files, drafts, submitting } = store.get();
    if (files === null || submitting) return;
    // Before any await, so a second click can't submit again.
    update({ submitting: true, submitError: null, submitted: false });
    let saved = false;
    try {
      const token = await session.getAccessToken();
      if (token === null) return;
      // Drafts for a locale whose file didn't load can't be checked, so they stay.
      const changes = Object.fromEntries(
        Object.entries(drafts).filter(([locale]) =>
          Object.hasOwn(files, locale),
        ),
      );
      if (Object.keys(changes).length > 0) {
        await createDraft(connection, token, changes);
        saved = true;
        update({
          files: Object.fromEntries(
            Object.entries(files).map(([locale, keys]) => [
              locale,
              { ...keys, ...changes[locale] },
            ]),
          ),
          submitted: true,
        });
        setDrafts((current) =>
          Object.fromEntries(
            Object.entries(current).filter(
              ([locale]) => !Object.hasOwn(changes, locale),
            ),
          ),
        );
      }
      // Saved first and pushed separately, so a failed push can't save the
      // draft twice. The push takes all of the user's drafts as one change.
      let loaded = await fetchOwn(token);
      if (push && loaded.pending.length > 0) {
        await pushDrafts(
          connection,
          token,
          loaded.pending.map(({ id }) => id),
        );
        loaded = await fetchOwn(token);
      }
      update({ ...loaded, submitted: true });
    } catch (error) {
      // Saved; only the reload after it failed, and `files` already has the edits.
      if (saved && !push) return;
      update({ submitError: toError(error) });
      // The draft is saved even if the push failed; show it as pending.
      if (saved) void load();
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
