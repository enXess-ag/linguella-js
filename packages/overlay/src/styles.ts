// One stylesheet for everything the overlay draws, inside its shadow root:
// the app's CSS can't reach it and it requires no CSS setup from the app.
export const css = `
:host { all: initial; }
* { box-sizing: border-box; }
.root, .editcard, .popup, .outline {
  position: fixed;
  z-index: 2147483647;
  color: #fafafa;
  font: 400 12px/1.5 ui-sans-serif, system-ui, sans-serif;
}
button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}
button:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
button:disabled { cursor: default; opacity: 0.6; }
.pill {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid #3f3f46;
  border-radius: 999px;
  background: #0f1011;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
  font-weight: 600;
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.pill:hover { background: #1b1c1d; }
.pill.dragging { cursor: grabbing; }
.dot { width: 6px; height: 6px; border-radius: 50%; background: #52525b; }
.dot.on { background: #4ade80; }
.card {
  position: absolute;
  width: 260px;
  padding: 12px;
  border: 1px solid #3f3f46;
  border-radius: 8px;
  background: #0f1011;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
}
.card.above { bottom: calc(100% + 8px); }
.card.below { top: calc(100% + 8px); }
.card.start { left: 0; }
.card.end { right: 0; }
.section + .section {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #27272a;
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.muted { color: #a1a1aa; }
.error { margin-top: 6px; color: #f87171; }
.switch {
  position: relative;
  width: 30px;
  height: 18px;
  flex: none;
  border: none;
  border-radius: 999px;
  background: #3f3f46;
  transition: background 200ms;
}
.switch::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fafafa;
  transition: transform 200ms;
}
.switch[aria-checked='true'] { background: #2563eb; }
.switch[aria-checked='true']::after { transform: translateX(12px); }
.button {
  padding: 4px 10px;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  background: #27272a;
}
.button:hover:not(:disabled) { background: #3f3f46; }
.button.primary { border-color: #2563eb; background: #2563eb; }
.button.primary:hover:not(:disabled) { background: #1d4ed8; }
.split { position: relative; display: flex; gap: 1px; }
.split > .button:first-child:not(:last-child) { border-start-end-radius: 0; border-end-end-radius: 0; }
.split > .button + .button { border-start-start-radius: 0; border-end-start-radius: 0; }
.menu {
  position: absolute;
  bottom: calc(100% + 4px);
  right: 0;
  padding: 4px;
  border: 1px solid #3f3f46;
  border-radius: 8px;
  background: #0f1011;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
}
.menu button {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  background: transparent;
  white-space: nowrap;
}
.menu button:hover { background: #27272a; }
.select {
  padding: 4px 24px 4px 8px;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  background: #27272a url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none' stroke='%23a1a1aa' stroke-width='1.5'%3E%3Cpath d='M1 1l4 4 4-4'/%3E%3C/svg%3E") no-repeat right 8px center;
  color: inherit;
  font: inherit;
  cursor: pointer;
  appearance: none;
}
.select:hover:not(:disabled) { background-color: #3f3f46; }
.select:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
.select:disabled { cursor: default; opacity: 0.6; }
.select option { background: #0f1011; color: #fafafa; }
.hint { margin-top: 6px; }
.editcard {
  top: 0;
  left: 0;
  visibility: hidden;
  width: 300px;
  max-height: calc(100vh - 16px);
  overflow: auto;
  padding: 10px 12px 12px;
  border: 1px solid #3f3f46;
  border-radius: 8px;
  background: #0f1011;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
}
.changes {
  margin: 0 0 8px;
  padding: 0;
  max-height: 200px;
  overflow: auto;
  list-style: none;
}
.changes li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 4px 0;
}
.changes li + li { border-top: 1px solid #27272a; }
.change {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  padding: 0;
  border: none;
  background: none;
  text-align: start;
}
.change:hover:not(:disabled) .key { text-decoration: underline; }
.change-value {
  overflow: hidden;
  color: #d4d4d8;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.actions { display: flex; gap: 6px; }
.count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #f59e0b;
  color: #18181b;
  font-size: 11px;
  text-align: center;
}
.key {
  overflow-wrap: anywhere;
  font: 12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
}
.close {
  flex: none;
  padding: 0 4px;
  border: none;
  background: none;
  color: #a1a1aa;
  font-size: 16px;
  line-height: 1;
}
.field { margin-top: 8px; }
.locale {
  color: #a1a1aa;
  font: 11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
}
.edited { color: #f59e0b; }
.variables { margin-top: 2px; }
.variables code { margin-left: 4px; font-family: ui-monospace, monospace; color: #d4d4d8; }
.warning { margin-top: 2px; color: #f59e0b; }
.link {
  margin-left: 6px;
  padding: 0;
  border: none;
  background: none;
  color: #fafafa;
  text-decoration: underline;
}
textarea {
  display: block;
  width: 100%;
  margin-top: 2px;
  padding: 4px 6px;
  border: 1px solid #3f3f46;
  border-radius: 6px;
  background: #09090b;
  color: inherit;
  font: inherit;
  resize: vertical;
}
textarea:focus-visible { outline: 2px solid #60a5fa; outline-offset: 0; }
textarea:disabled { opacity: 0.6; }
.popup {
  top: 0;
  left: 0;
  visibility: hidden;
  /* It opens over neighbouring text, which must stay hoverable. */
  pointer-events: none;
  max-width: 320px;
  padding: 8px 10px;
  border: 1px solid #3f3f46;
  border-radius: 8px;
  background: #18181b;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.25);
}
.popup .heading { margin-bottom: 4px; color: #a1a1aa; font-size: 11px; }
.popup .heading.edited { margin-top: 8px; color: #f59e0b; }
.popup .entry + .entry { margin-top: 8px; }
.popup .hint { margin-top: 8px; color: #a1a1aa; font-size: 11px; }
.translations {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 10px;
  row-gap: 2px;
}
.outline {
  z-index: 2147483646;
  border: 2px solid #2563eb;
  border-radius: 4px;
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .switch, .switch::after { transition: none; }
}
`;

// The one rule outside the shadow root: drafts previewed in the app's own text.
export const documentCss = `
[data-linguella-message][data-linguella-edited] {
  text-decoration: underline dashed #f59e0b;
  text-underline-offset: 3px;
}
`;
