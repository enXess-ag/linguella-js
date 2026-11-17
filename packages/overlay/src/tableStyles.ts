// The translation table, styled like the one in the Linguella web app (its dark theme).
export const tableCss = `
.drawer {
  --surface: #0f1011;
  --raised: #141516;
  --overlay: #18191a;
  --text: #f7f8f8;
  --muted: #9ea2a9;
  --accent-text: #7681d8;
  --border: rgb(255 255 255 / 0.08);
  --border-subtle: rgb(255 255 255 / 0.05);
  --border-strong: rgb(255 255 255 / 0.16);
  --hover: rgb(255 255 255 / 0.05);
  --accent: #6c5ce7;
  --accent-hover: #7c6eea;
  --accent-muted: rgb(108 92 231 / 0.15);
  --focus-ring: rgb(94 106 210 / 0.2);
  --danger: #f15a4f;
  --danger-muted: rgb(240 68 56 / 0.14);
  --warning-muted: rgb(253 176 34 / 0.12);
  --mono: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, monospace;
  position: fixed;
  z-index: 2147483647;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(960px, 100vw);
  padding: 16px;
  border-left: 1px solid var(--border);
  background: #010102;
  box-shadow: -8px 0 24px rgb(0 0 0 / 0.6);
  color: var(--text);
  font: 400 13px/1.5 'Inter Variable', Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
.drawer button { font: inherit; }
.drawer .row { display: flex; align-items: center; gap: 12px; }
.drawer .title { margin: 0; font-size: 15px; font-weight: 590; }
.drawer .stats { color: var(--muted); }
.drawer .spacer { margin-inline-start: auto; }
.drawer .close { font-size: 18px; }
.drawer .error { margin: 0; color: var(--danger); }
.drawer .muted { color: var(--muted); }
.drawer .button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--raised);
  color: var(--text);
  font-weight: 510;
  white-space: nowrap;
}
.drawer .button:hover:not(:disabled) { background: var(--overlay); }
.drawer .button.primary { border-color: transparent; background: var(--accent); color: #fff; }
.drawer .button.primary:hover:not(:disabled) { background: var(--accent-hover); }
.drawer .button:disabled { cursor: not-allowed; opacity: 0.5; }
.drawer button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.confirm {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}
.confirm p { margin: 0; }
.search {
  width: 100%;
  max-width: 20rem;
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  outline: none;
  background: var(--surface);
  color: var(--text);
  font: inherit;
}
.search:hover { border-color: var(--border-strong); }
.search:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--focus-ring); }
.segmented { display: inline-flex; gap: 2px; padding: 2px; border: 1px solid var(--border-subtle); border-radius: 6px; background: var(--raised); }
.segmented button {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
  font-weight: 510;
  white-space: nowrap;
}
.segmented button:hover { background: var(--hover); color: var(--text); }
.segmented button[aria-checked='true'] { background: var(--overlay); color: var(--text); }
.scroller {
  position: relative;
  flex: 1;
  min-height: 12rem;
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}
.grid { width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed; }
.grid th, .grid td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--border-subtle);
  overflow-wrap: anywhere;
  text-align: start;
  vertical-align: top;
}
.grid thead th {
  position: sticky;
  z-index: 1;
  top: 0;
  border-bottom-color: var(--border);
  background: var(--raised);
  color: var(--muted);
  font-size: 12px;
  font-weight: 510;
  white-space: nowrap;
}
.grid .head { display: flex; align-items: center; gap: 8px; }
.grid .key {
  position: sticky;
  z-index: 1;
  left: 0;
  border-right: 1px solid var(--border);
  background-color: var(--surface);
  color: var(--muted);
  font: 400 12px/1.5 var(--mono);
}
.grid thead .key { z-index: 2; background-color: var(--raised); }
.grid .partial { background-image: linear-gradient(var(--warning-muted), var(--warning-muted)); }
.grid .empty-row { background-image: linear-gradient(var(--danger-muted), var(--danger-muted)); }
.grid .target { background-image: linear-gradient(var(--accent-muted), var(--accent-muted)); }
.grid td.editable { padding: 0; }
.grid td.marked { position: relative; }
.grid td.missing { box-shadow: inset 2px 0 0 var(--danger); }
.grid td.changed { box-shadow: inset 2px 0 0 var(--accent); }
.cell-button {
  display: block;
  width: 100%;
  min-height: 2.25rem;
  padding: 8px 12px;
  border: none;
  background: transparent;
  color: inherit;
  line-height: inherit;
  text-align: start;
  white-space: pre-wrap;
  cursor: text;
}
.cell-button:hover { background: var(--hover); }
.cell-button[aria-disabled='true'] { cursor: not-allowed; opacity: 0.5; }
.drawer .cell-button:focus-visible, .cell-editor { outline: 2px solid var(--accent); outline-offset: -2px; }
.marked .cell-button { padding-inline-end: 3.25rem; }
.cell-editor {
  display: block;
  width: 100%;
  margin: 0;
  padding: 8px 12px;
  border: none;
  border-radius: 0;
  background: var(--overlay);
  color: var(--text);
  font: inherit;
  resize: none;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 510;
  white-space: nowrap;
}
.chip.danger { background: var(--danger-muted); color: var(--danger); }
.chip.accent { background: var(--accent-muted); color: var(--accent-text); }
.badges { position: absolute; top: 8px; right: 8px; display: flex; gap: 4px; }
.badge { padding: 1px 4px; border: none; }
.undo { background: var(--raised); color: var(--muted); }
.undo:hover:not(:disabled) { color: var(--text); }
.undo:disabled { cursor: not-allowed; opacity: 0.5; }
.marked.two .cell-button { padding-inline-end: 5.5rem; }
.show {
  padding: 0;
  border: none;
  background: none;
  color: var(--text);
  text-align: start;
  text-decoration: underline dotted var(--border-strong);
  text-underline-offset: 3px;
}
.show:hover { text-decoration-color: currentColor; }
button.badge:hover { background: var(--hover); }
.variant { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
.variant code { color: var(--muted); font: 12px/1.5 var(--mono); }
.popover {
  position: absolute;
  z-index: 3;
  top: 32px;
  right: 8px;
  width: 16rem;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--overlay);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.6), 0 1px 2px rgb(0 0 0 / 0.4);
}
.popover p { margin: 0 0 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.popover ul { max-height: 14rem; margin: 0; padding: 0; overflow-y: auto; list-style: none; }
.popover li button {
  display: flex;
  justify-content: space-between;
  width: 100%;
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--text);
  font: 12px/1.5 var(--mono);
  text-align: start;
}
.popover li button:hover { background: var(--hover); }
.no-results { padding: 24px; color: var(--muted); text-align: center; }
.drawer .actions { display: flex; gap: 8px; margin-inline-start: auto; }
.drawer .link { color: var(--text); }
span.badge { pointer-events: none; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;
