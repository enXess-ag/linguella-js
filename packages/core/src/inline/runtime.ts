import type { Linguella, Snapshot } from '../runtime';
import { createStore } from '../store';
import type {
  AnyMessage,
  LinguellaConfig,
  MessageArgs,
  MessageData,
} from '../types';
import { createEditor } from './editor';
import type { EditorApi, EditorState } from './editor';
import type { Connection } from './oauth';
import { createSession } from './session';
import type { SessionApi, SessionState } from './session';
import { interpolate, variablesIn } from './variables';

/** What a message was rendered with, so the overlay can show and edit it. */
export interface MessageEntry {
  message: AnyMessage;
  data: unknown;
}

export interface InlineLinguellaOptions {
  /** Enables signing in to Linguella and editing. */
  connection?: Connection | undefined;
}

export interface InlineSnapshot extends Snapshot {
  showKeys: boolean;
  session: SessionState | null;
  /** Null without a connection. Editing and selection are off while signed out. */
  editor: EditorState | null;
}

/**
 * The runtime with everything inline editing needs, without any framework.
 * Its `t()` records the text it returns; the overlay renders its UI from it.
 */
export interface InlineRuntime extends Linguella<InlineSnapshot> {
  setShowKeys: (showKeys: boolean) => void;
  /** What a message shows, with the current draft if it has one. */
  textOf: (
    message: AnyMessage,
    data: unknown,
    locale?: string,
  ) => { text: string; edited: boolean };
  /** The message in `locale`, or undefined when the library can't tell. */
  renderIn: (
    message: AnyMessage,
    data: unknown,
    locale: string,
  ) => string | undefined;
  variablesIn: (template: string) => Set<string>;
  /**
   * Registers the element a message is rendered into. Returns the cleanup, so
   * it fits a React ref callback, a Svelte action or a Vue directive as is.
   */
  track: (element: Element, entry: MessageEntry) => () => void;
  /** Each tracked element on the page, so a hover can find what it shows. */
  rendered: ReadonlyMap<Element, MessageEntry>;
  /** The messages whose `t()` returned this text, by id. */
  entriesForText: (text: string) => ReadonlyMap<string, MessageEntry>;
  session: SessionApi | null;
  editor: EditorApi | null;
}

/** Per message; its data, and so its texts, can vary endlessly. */
const TEXTS_PER_MESSAGE = 50;

export function createInlineLinguella(
  config: LinguellaConfig,
  { connection }: InlineLinguellaOptions = {},
): InlineRuntime {
  const session = connection ? createSession(connection) : null;
  const editor =
    session && connection ? createEditor(connection, session) : null;
  const own = createStore({ locale: config.getLocale(), showKeys: false });
  const syncLocale = () =>
    own.set((current) =>
      current.locale === config.getLocale()
        ? current
        : { ...current, locale: config.getLocale() },
    );
  config.subscribeLocale?.(syncLocale);

  const build = (): InlineSnapshot => {
    const signedIn = Boolean(session?.store.get().session);
    const editorState = editor?.store.get();
    return {
      ...own.get(),
      session: session?.store.get() ?? null,
      editor: editorState
        ? {
            ...editorState,
            editing: editorState.editing && signedIn,
            selected: signedIn ? editorState.selected : null,
          }
        : null,
    };
  };

  let snapshot = build();
  const listeners = new Set<() => void>();
  const onChange = () => {
    snapshot = build();
    for (const listener of Array.from(listeners)) listener();
  };
  own.subscribe(onChange);
  session?.store.subscribe(onChange);
  editor?.store.subscribe(onChange);

  const rendered = new Map<Element, MessageEntry>();
  // What `t()` handed out lately, by message id and text. Its strings end up in
  // attributes like `placeholder`, which can't hold a tagged element, so hovers
  // match them here.
  const registry = new Map<string, Map<string, MessageEntry>>();

  const textOf = (message: AnyMessage, data: unknown, locale?: string) => {
    const { showKeys, locale: current } = own.get();
    if (showKeys) return { text: config.resolveId(message), edited: false };
    const target = locale ?? current;
    const id = config.resolveId(message);
    const format = config.formatDraft ?? interpolate;
    // Signed out, the app's own texts; the drafts wait for the next sign-in.
    const state = session?.store.get().session
      ? editor?.store.get()
      : undefined;
    const draft = state?.drafts[target]?.[id];
    if (draft !== undefined) {
      return { text: format(draft, data, target), edited: true };
    }
    // What's saved at Linguella can be newer than what the app was built with.
    const saved = state?.files?.[target]?.[id];
    if (typeof saved === 'string') {
      return { text: format(saved, data, target), edited: false };
    }
    const text =
      target === current
        ? message(data)
        : config.renderIn?.(message, data, target);
    return { text: text ?? '', edited: false };
  };

  function t<F extends AnyMessage>(
    message: F,
    ...args: MessageArgs<MessageData<F>>
  ): string;
  function t(message: AnyMessage, data?: unknown): string {
    const { text } = textOf(message, data);
    const id = config.resolveId(message);
    const texts = registry.get(id) ?? new Map<string, MessageEntry>();
    // Re-inserted, so the oldest text comes first.
    texts.delete(text);
    texts.set(text, { message, data });
    if (texts.size > TEXTS_PER_MESSAGE) {
      const [oldest] = texts.keys();
      if (oldest !== undefined) texts.delete(oldest);
    }
    registry.set(id, texts);
    return text;
  }

  return {
    config,
    getSnapshot: () => snapshot,
    subscribe(listener) {
      // Subscribing means the runtime is in use, unlike creating it.
      editor?.start();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async setLocale(locale) {
      await config.setLocale(locale);
      syncLocale();
    },
    setShowKeys: (showKeys) => own.set((current) => ({ ...current, showKeys })),
    t,
    textOf,
    renderIn: (message, data, locale) =>
      locale === own.get().locale
        ? message(data)
        : config.renderIn?.(message, data, locale),
    variablesIn: config.variablesIn ?? variablesIn,
    track(element, entry) {
      rendered.set(element, entry);
      return () => {
        if (rendered.get(element) === entry) rendered.delete(element);
      };
    },
    rendered,
    entriesForText(text) {
      const found = new Map<string, MessageEntry>();
      for (const [id, texts] of registry) {
        const entry = texts.get(text);
        if (entry) found.set(id, entry);
      }
      return found;
    },
    session,
    editor,
  };
}

/** Whether the runtime was built for inline editing. */
export function isInlineRuntime(runtime: Linguella): runtime is InlineRuntime {
  return 'track' in runtime;
}
