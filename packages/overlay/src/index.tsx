/** @jsxImportSource preact */
import { render } from 'preact';
import { useEffect, useMemo, useReducer, useState } from 'preact/hooks';
import {
  readStored,
  writeStored,
  type InlineRuntime,
} from '@linguella/core/internal';
import { OverlayContext, type Filter } from './context';
import { HOST_ATTRIBUTE } from './dom';
import { EditCard } from './EditCard';
import { ClickToEdit, Hover } from './Hover';
import { Panel } from './Panel';
import { Table } from './Table';
import { css, documentCss } from './styles';
import { tableCss } from './tableStyles';

/**
 * Shows the inspector and editor until the returned function is called, in its
 * own shadow root, so it works the same next to any framework.
 */
export function mountOverlay(runtime: InlineRuntime): () => void {
  const host = document.createElement('div');
  host.setAttribute(HOST_ATTRIBUTE, '');
  const root = host.attachShadow({ mode: 'open' });
  const documentStyle = document.createElement('style');
  documentStyle.textContent = documentCss;

  document.head.append(documentStyle);
  document.body.append(host);
  // `window.opener` is typed `any`. In the sign-in popup, the panel would
  // cover the consent page.
  const opener: unknown = window.opener;
  const panel = opener === null || opener === undefined;
  render(<Overlay runtime={runtime} root={root} panel={panel} />, root);

  return () => {
    render(null, root);
    host.remove();
    documentStyle.remove();
  };
}

const POPUPS_STORAGE_KEY = 'linguella:popups';
const TABLE_STORAGE_KEY = 'linguella:table-open';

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
  const [table, setTable] = useState(() =>
    readStored('localStorage', TABLE_STORAGE_KEY, false),
  );
  useEffect(
    () => writeStored('localStorage', TABLE_STORAGE_KEY, table),
    [table],
  );
  const [filter, setFilter] = useState<Filter>('all');
  const value = useMemo(
    () => ({
      runtime,
      snapshot,
      root,
      popups,
      setPopups,
      table,
      setTable,
      filter,
      setFilter,
    }),
    [runtime, snapshot, root, popups, table, filter],
  );

  return (
    <OverlayContext.Provider value={value}>
      <style>{css + tableCss}</style>
      {panel ? <Panel /> : null}
      {/* Over the panel, under the edit card and popups: same z-index, so DOM order decides. */}
      {panel && table && snapshot.session?.session ? <Table /> : null}
      <EditCard />
      <Hover />
      {snapshot.session?.session ? <ClickToEdit /> : null}
    </OverlayContext.Provider>
  );
}
