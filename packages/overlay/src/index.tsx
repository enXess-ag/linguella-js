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

/**
 * Shows the inspector and editor until the returned function is called, in its
 * own shadow root, so it works the same next to any framework.
 */
export function mountOverlay(runtime: InlineRuntime): () => void {
  const host = document.createElement('div');
  host.setAttribute(HOST_ATTRIBUTE, '');
  const root = host.attachShadow({ mode: 'open' });

  // Constructed sheets aren't inline styles, so pages with a strict CSP style-src still style the overlay.
  const documentSheet = new CSSStyleSheet();
  documentSheet.replaceSync(documentCss);

  const shadowSheet = new CSSStyleSheet();
  shadowSheet.replaceSync(css);

  root.adoptedStyleSheets = [shadowSheet];

  document.adoptedStyleSheets = [...document.adoptedStyleSheets, documentSheet];
  document.body.append(host);

  // `window.opener` is typed `any`. In the sign-in popup, the panel would
  // cover the consent page.
  const opener: unknown = window.opener;
  const panel = opener === null || opener === undefined;
  render(<Overlay runtime={runtime} root={root} panel={panel} />, root);

  return () => {
    render(null, root);
    host.remove();
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
      (sheet) => sheet !== documentSheet,
    );
  };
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
    // It may have changed between rendering and subscribing.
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
      {panel ? <Panel /> : null}
      <EditCard />
      <Hover />
      {snapshot.session?.session ? <ClickToEdit /> : null}
    </OverlayContext.Provider>
  );
}
