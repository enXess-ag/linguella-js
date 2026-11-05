import type { Connection } from './oauth';
import { fetchFiles, RequestError, submitFiles } from './project';
import type { Files } from './project';
import type { SessionApi } from './session';
import { isRecord, toError } from '../guards';
import { createStore } from '../store';
import type { Store } from '../store';

/** Locale → key → edited value. */
export type Drafts = Record<string, Record<string, string>>;

export interface Selection {
  key: string;
  /** The text it was opened from; the edit card sits next to it. */
  anchor: Element;
}

export interface EditorState {
  editing: boolean;
  files: Files | null;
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
  setEditing: (editing: boolean) => void;
  select: (selection: Selection | null) => void;
  setDraft: (locale: string, key: string, value: string) => void;
  /** Drops the key's drafts, in one locale or all. */
  revert: (key: string, locale?: string) => void;
  discard: () => void;
  submit: () => void;
}

const NO_DRAFTS: Drafts = {};

export function changeCount(drafts: Drafts): number {
  return Object.values(drafts).reduce(
    (count, edits) => count + Object.keys(edits).length,
    0,
  );
}

function storageKey(connection: Connection): string {
  return `linguella:drafts:${connection.clientId}`;
}

function readDrafts(connection: Connection): Drafts {
  try {
    const stored = sessionStorage.getItem(storageKey(connection));
    if (stored === null) return NO_DRAFTS;
    const parsed: unknown = JSON.parse(stored);
    return isDrafts(parsed) ? parsed : NO_DRAFTS;
  } catch {
    return NO_DRAFTS;
  }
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

function writeDrafts(connection: Connection, drafts: Drafts): void {
  try {
    if (Object.keys(drafts).length > 0) {
      sessionStorage.setItem(storageKey(connection), JSON.stringify(drafts));
    } else {
      sessionStorage.removeItem(storageKey(connection));
    }
  } catch {}
}

export function createEditor(
  connection: Connection,
  session: SessionApi,
): EditorApi {
  const store = createStore<EditorState>({
    editing: false,
    files: null,
    loadError: null,
    selected: null,
    drafts: readDrafts(connection),
    submitting: false,
    submitError: null,
    submitted: false,
  });
  const update = (patch: Partial<EditorState>) =>
    store.set((current) => ({ ...current, ...patch }));
  const setDrafts = (change: (drafts: Drafts) => Drafts) => {
    const drafts = change(store.get().drafts);
    update({ drafts });
    writeDrafts(connection, drafts);
  };

  const load = async () => {
    try {
      const token = await session.getAccessToken();
      if (token !== null)
        update({ files: await fetchFiles(connection, token), loadError: null });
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
      update({ files: await fetchFiles(connection, token) });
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
          files: await fetchFiles(connection, token),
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

  return {
    store,
    start,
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
  };
}
