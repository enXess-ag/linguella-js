/** @jsxImportSource preact */
import { render } from 'preact';
import { useEffect, useMemo, useReducer, useState } from 'preact/hooks';
import {
  readStored,
  writeStored,
  type InlineRuntime,
} from '@linguella/core/internal';
import { OverlayContext } from './context';
import { HOST_ATTRIBUTE } from './dom';
import { EditCard } from './EditCard';
import { ClickToEdit, Hover } from './Hover';
import { Panel } from './Panel';
import { css, documentCss } from './styles';

export interface OverlayOptions {
  /** Off to build your own controls on the runtime. */
  panel?: boolean | undefined;
}

/**
 * Shows the inspector and editor for a runtime, until the returned function
 * is called. Rendered with Preact into its own shadow root, so it works the
 * same next to any framework, or none.
 */
export function mountOverlay(
  runtime: InlineRuntime,
  { panel = true }: OverlayOptions = {},
): () => void {
  const host = document.createElement('div');
  host.setAttribute(HOST_ATTRIBUTE, '');
  const root = host.attachShadow({ mode: 'open' });
  const documentStyle = document.createElement('style');
  documentStyle.textContent = documentCss;

  document.head.append(documentStyle);
  document.body.append(host);
  // It would cover the consent page in the sign-in popup.
  render(
    <Overlay runtime={runtime} root={root} panel={panel && !hasOpener()} />,
    root,
  );

  return () => {
    render(null, root);
    host.remove();
    documentStyle.remove();
  };
}

/** Whether this window was opened by another, like the sign-in popup. */
function hasOpener(): boolean {
  // Typed `any`; `null` when there is no opener.
  const opener: unknown = window.opener;
  return opener !== null && opener !== undefined;
}

const POPUPS_STORAGE_KEY = 'linguella:popups';

function Overlay({
  runtime,
  root,
  panel,
}: {
  runtime: InlineRuntime;
  root: ShadowRoot;
  panel: boolean;
}) {
  const [, update] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    const unsubscribe = runtime.subscribe(() => update(undefined));
    // It may have changed between the render and now.
    update(undefined);
    return unsubscribe;
  }, [runtime]);
  const snapshot = runtime.getSnapshot();
  const [popups, setPopups] = useState(() =>
    readStored('localStorage', POPUPS_STORAGE_KEY, true),
  );
  useEffect(
    () => writeStored('localStorage', POPUPS_STORAGE_KEY, popups),
    [popups],
  );
  const value = useMemo(
    () => ({ runtime, snapshot, root, popups, setPopups }),
    [runtime, snapshot, root, popups],
  );

  return (
    <OverlayContext.Provider value={value}>
      <style>{css}</style>
      {panel ? <Panel /> : null}
      <EditCard />
      <Hover />
      {snapshot.session?.session ? <ClickToEdit /> : null}
    </OverlayContext.Provider>
  );
}
