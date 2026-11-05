# linguella

pnpm workspace:

- `packages/core` (`@linguella/core`): `createLinguella(adapter)`, which returns `{ m, linguella }`: the messages and the runtime (locale and `t`).
  - `@linguella/core/adapters/*`: one adapter per i18n library: `paraglide`, `i18next`, `formatjs` (react-intl's engine) and `custom` for any string-keyed `t(id, data)`.
  - `@linguella/core/internal`: what the framework and overlay packages need, including the headless inline editing runtime (session, drafts, submit, the registry of rendered messages). Not a stable API.
- `packages/overlay` (`@linguella/overlay`): the inline editing UI (panel, hover card, edit card), written once with Preact and rendered into its own shadow root. Loaded lazily by the framework packages.
- `packages/react` (`@linguella/react`): `LinguellaProvider`, `useI18n` and `<Message>` for React 19.
- `packages/vite` (`@linguella/vite`): the `linguella({ inline, connection })` plugin that switches inline editing on.
- `packages/next14` (`@linguella/next14`): legacy support for Next 14 (App Router, webpack, React 18). See [Next 14](#next-14-legacy).
- `examples/react`: Vite + React demo using Paraglide, i18next and FormatJS.
- `examples/next14`: Next 14 App Router demo using i18next.

## Usage

```ts
// vite.config.ts
import { linguella } from '@linguella/vite';

plugins: [
  linguella({
    inline: env.LINGUELLA_ENABLE_INLINE_EDITING === '1',
    connection: { clientId, url }, // optional: enables signing in and editing
  }),
];
```

```tsx
// i18n.ts: once, at module level
import { createLinguella } from '@linguella/core';
import { i18next } from '@linguella/core/adapters/i18next';

export const { m, linguella } = createLinguella(i18next<AppMessages>(i18n));

// App.tsx
import { LinguellaProvider, Message, useI18n } from '@linguella/react';

<LinguellaProvider linguella={linguella}>…</LinguellaProvider>;

const { t, locale, locales, setLocale } = useI18n();
<Message message={m.cart_items} data={{ count: 2 }} />;
```

Use `<Message>` for text on the page, so the overlay can point at exactly that message. Use `t()` for strings outside of markup, like `placeholder` or `title`.

Inline editing is opt-in per build. The packages have a plain and an inline entry, picked by the `linguella-inline` export condition (`#runtime` in core, `#mode` in react). The plugin sets that condition only when `inline` is on, and serves the connection as `virtual:linguella/options`. Without it, none of the inline code ends up in the bundle, and messages render as plain `message(data)` calls. Inline builds keep function names, since the Paraglide adapter reads message ids from them.

## Next 14 (legacy)

`@linguella/next14` supports an existing Next 14 app with App Router, webpack (not `--turbo`) and React 18. It lives in its own package, so the packages above stay React 19 and Vite only.

```js
// next.config.mjs (or next.config.js)
import { withLinguella } from '@linguella/next14/config';

export default withLinguella(nextConfig, {
  inline: process.env.LINGUELLA_ENABLE_INLINE_EDITING === '1',
  connection: { clientId, url }, // optional
});
```

```tsx
// app/i18n.ts: import only from client components
export const { m, linguella } = createLinguella(i18next<AppMessages>(i18n));

// app/providers.tsx
('use client');
import { LinguellaProvider } from '@linguella/next14';

export function Providers({ children }) {
  return (
    <LinguellaProvider linguella={linguella}>{children}</LinguellaProvider>
  );
}

// app/layout.tsx (Server Component)
<body>
  <Providers>{children}</Providers>
</body>;
```

`<Message>` and `useI18n()` come from `@linguella/next14`, with the same API as `@linguella/react`.

What `withLinguella` does:

- Adds `@linguella/core`, `@linguella/overlay` and `@linguella/next14` to `transpilePackages`, since they ship TypeScript source.
- With `inline`, adds the `linguella-inline` condition **to the browser compilation only**. The server renders with the plain runtime, which doesn't touch `window` or `sessionStorage`. Until hydration has finished, `<Message>` and `t()` render plain text too, so the first browser render matches the server's HTML. After that they switch to the inline ones, with drafts and the overlay.
- Writes the connection to `node_modules/.cache/linguella/options.mjs` and points `virtual:linguella/options` at it. Webpack has no virtual modules.
- With `inline`, turns off minification in production builds: Next 14's minifier can't keep function names, and the Paraglide adapter needs them.

## Writing a framework package

A framework package only wires the runtime into the framework:

1. Take the `linguella` from `createLinguella()` and provide it through the framework's DI.
2. Re-render on `linguella.subscribe`, reading `linguella.getSnapshot()` (it follows the `useSyncExternalStore` contract).
3. Expose `t = linguella.t`, and render messages as `message(data)`.

Inline editing goes in a second entry, picked by the `linguella-inline` condition through a subpath import (see `#mode` in `packages/react/package.json`), so builds without it don't ship it:

1. Narrow the runtime with `isInlineRuntime()` from `@linguella/core/internal`.
2. Render each message as `runtime.textOf(message, data).text`:
   - wrap it in `<span data-linguella-message>`, adding `data-linguella-edited` when `edited`
   - register the element with `runtime.track(element, { message, data })`; it returns its cleanup
3. On mount, call `mountOverlay(runtime)` from a dynamic `import('@linguella/overlay')`, and call what it returns on unmount.

## Development

The packages are consumed as TypeScript source (no build step yet).

```sh
pnpm install
pnpm dev        # run the React example
pnpm build      # type-check + build the React example
pnpm typecheck  # type-check all packages
pnpm test       # run the unit tests
pnpm lint
pnpm format
```

Set `LINGUELLA_ENABLE_INLINE_EDITING=1` to enable inline editing in the examples. Add `LINGUELLA_CLIENT_ID` (and optionally `LINGUELLA_URL`) to sign in and edit against a Linguella project. Run the Next 14 example with `pnpm --filter linguella-example-next14 dev`.
