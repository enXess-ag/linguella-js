# Linguella for JavaScript

Connects your app's i18n library to Linguella. Your app keeps using Paraglide, i18next or FormatJS as it does today. On top of that, an optional **inline editing** build lets translators see which message each text on the page comes from, edit it in place and submit their changes to your Linguella project.

| Package                                  | What it is                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------- |
| [`@linguella/core`](packages/core)       | `createLinguella()` and the adapters for Paraglide, i18next, FormatJS and custom libraries. |
| [`@linguella/react`](packages/react)     | `LinguellaProvider`, `useI18n()` and `<Message>` for React 19.                              |
| [`@linguella/vite`](packages/vite)       | Vite plugin that switches inline editing on.                                                |
| [`@linguella/next`](packages/next)       | Config wrapper and bindings for Next 16 (App Router, Turbopack).                            |
| [`@linguella/next14`](packages/next14)   | Config wrapper and bindings for Next 14 (App Router, webpack, React 18).                    |
| [`@linguella/overlay`](packages/overlay) | The inline editing UI. Loaded automatically by the framework packages; don't install it.    |

- [Getting started (React + Vite)](#getting-started-react--vite)
- [Adapters](#adapters)
- [Typing your messages](#typing-your-messages)
- [API](#api)
- [Inline editing](#inline-editing)
- [Next 16](#next-16)
- [Next 14](#next-14)
- [Known limitations](#known-limitations)
- [Contributing](#contributing)

## Getting started (React + Vite)

```sh
npm install @linguella/core @linguella/react
npm install -D @linguella/vite
```

**1. Create the runtime once, at module level**, with the adapter for your i18n library (see [Adapters](#adapters)):

```ts
// src/i18n.ts
import { createLinguella } from '@linguella/core';
import { i18next } from '@linguella/core/adapters/i18next';

import i18n from './i18next-instance'; // your initialized i18next instance

export const { m, linguella } = createLinguella(i18next<AppMessages>(i18n));
```

`m` holds your messages as functions (`m.cart_items({ count: 2 })`), `linguella` is the runtime you hand to the provider.

**2. Provide it, and render messages:**

```tsx
// src/App.tsx
import { LinguellaProvider, Message, useI18n } from '@linguella/react';

import { linguella, m } from './i18n';

export function App() {
  return (
    <LinguellaProvider linguella={linguella}>
      <Cart />
    </LinguellaProvider>
  );
}

function Cart() {
  const { t, locale, locales, setLocale } = useI18n();
  return (
    <>
      <h1>
        <Message message={m.cart_items} data={{ count: 2 }} />
      </h1>
      <input placeholder={t(m.search)} />
      <select value={locale} onChange={(e) => void setLocale(e.target.value)}>
        {locales.map((l) => (
          <option key={l}>{l}</option>
        ))}
      </select>
    </>
  );
}
```

Use `<Message>` for text on the page, so inline editing can point at exactly that message. Use `t()` for strings outside of markup, like `placeholder`, `title` or `aria-label`.

**3. Add the Vite plugin**, so a build can switch inline editing on (see [Inline editing](#inline-editing)):

```ts
// vite.config.ts
import { linguella } from '@linguella/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      // …your other plugins
      linguella({
        inline: env.LINGUELLA_ENABLE_INLINE_EDITING === '1',
        connection: env.LINGUELLA_CLIENT_ID
          ? {
              clientId: env.LINGUELLA_CLIENT_ID,
              url: 'https://app.linguella.li',
            }
          : undefined,
      }),
    ],
  };
});
```

Requires Vite 8. With `inline` off, the build contains none of the inline editing code: messages render as plain `message(data)` calls.

## Adapters

Each adapter is its own entry point, so your bundle only contains the one you use.

### Paraglide

```ts
import { createLinguella } from '@linguella/core';
import { paraglide } from '@linguella/core/adapters/paraglide';

import { m as messages } from './paraglide/messages';
import * as runtime from './paraglide/runtime';

export const { m, linguella } = createLinguella(
  paraglide({ messages, runtime }),
);
```

Messages and their data are typed by Paraglide. Locale switches call Paraglide's `setLocale` with `{ reload: false }`.

### i18next

```ts
import { createLinguella } from '@linguella/core';
import { i18next } from '@linguella/core/adapters/i18next';

export const { m, linguella } = createLinguella(i18next<AppMessages>(i18n));
```

Pass an initialized instance. `AppMessages` describes your keys and their data (see [Typing your messages](#typing-your-messages)).

- **Locales** come from `resources`, or from `supportedLngs` when the translations are loaded by a backend. Set one of them, or `locales` is empty.
- **The current locale** is i18next's `resolvedLanguage`, so `en-US` with `en` translations reports `en`.
- **Locale changes** made directly with `i18n.changeLanguage()`, for example by a language detector, are followed too.
- **Drafts** use your `interpolation.prefix`/`suffix` (`{{name}}` by default).

### FormatJS (react-intl)

```ts
import { createLinguella } from '@linguella/core';
import { formatjs } from '@linguella/core/adapters/formatjs';

import en from './messages/en.json';
import de from './messages/de.json';

export const { m, linguella } = createLinguella(
  formatjs<AppMessages>({ messages: { en, de }, locale: 'en' }),
);
```

Messages are ICU. The adapter owns the FormatJS `intl` instance per locale. Message data can hold strings, numbers, booleans, `bigint`s, dates, `null` and `undefined`; rich-text functions (`b: (chunks) => <b>{chunks}</b>`) are not supported, since messages return strings.

### Any other library

`custom` connects anything with a string-keyed `t(id, data)`:

```ts
import { createLinguella } from '@linguella/core';
import { custom } from '@linguella/core/adapters/custom';

export const { m, linguella } = createLinguella(
  custom<AppMessages>({
    translate: (id, data) => myLib.t(id, data),
    // Optional: lets inline editing show every translation.
    translateIn: (id, data, locale) => myLib.t(id, data, { locale }),
    locales: ['en', 'de'],
    getLocale: () => myLib.locale,
    setLocale: (locale) => myLib.setLocale(locale), // may return a promise
    // Optional, when the locale can also change without `setLocale`:
    // subscribeLocale: (listener) => myLib.on('localeChange', listener),
    // Optional, for drafts in another syntax than `{name}`:
    // formatDraft: (template, data, locale) => string,
    // variablesIn: (template) => Set<string>,
  }),
);
```

## Typing your messages

The i18next, FormatJS and custom adapters take a schema: each key, with the data its message takes.

```ts
import type { WeakMessageSchema } from '@linguella/core';

type AppMessages = {
  welcome: undefined; // no data: m.welcome()
  cart_items: { count: number }; // required: m.cart_items({ count: 2 })
  sign_off: { name?: string }; // all optional: m.sign_off() works too
};
```

Typing every key up front is not required. `WeakMessageSchema` accepts any data for every key, and still checks the keys when you pass them:

```ts
import en from './messages/en.json';

// Keys checked, data unchecked; tighten messages one by one.
type AppMessages = WeakMessageSchema<keyof typeof en> & {
  cart_items: { count: number };
};
```

## API

### `createLinguella(adapter)` (`@linguella/core`)

Returns `{ m, linguella }`. Call it once, at module level, not inside a component.

### `<LinguellaProvider linguella={linguella}>`

Provides the runtime to `useI18n()` and `<Message>`, and re-renders them when the locale (or, with inline editing, a draft) changes. With inline editing on, it also loads the overlay.

### `useI18n()`

| Field               | Type                | Description                                                            |
| ------------------- | ------------------- | ---------------------------------------------------------------------- |
| `t(message, data)`  | `string`            | The message as a string, for attributes and other non-markup places.   |
| `locale`            | `string`            | The current locale.                                                    |
| `locales`           | `readonly string[]` | Every locale the app can switch to.                                    |
| `setLocale(locale)` | `Promise<void>`     | Switches the i18n library's locale and re-renders once it has settled. |

`t()` and `<Message>` are typed by the message: `data` is required, optional or not allowed, depending on the message.

### `<Message message={m.key} data={…} />`

Renders the message as text. With inline editing, it renders a `<span data-linguella-message>` the overlay can find.

## Inline editing

An inline editing build adds a small **Linguella** button to the page. From it, anyone can:

- **Show keys**: replace every text by its message key.
- **Show popups**: hover a text to see its key, or with "Show keys" on, all its translations.
- **Switch the language.**

With a [connection](#connecting-to-your-linguella-project), translators can also sign in and edit:

- Switch **Edit texts** on and click a text, or <kbd>Alt</kbd>/<kbd>⌥</kbd>+click it at any time. An edit card opens with the text in every locale.
- Edits are drafts. The page previews them in place, underlined, and the button shows how many there are. Drafts are kept in the browser tab (`sessionStorage`), so they survive reloads but not closing the tab.
- **Submit** sends all drafts to the Linguella project in one change. If someone else submitted in the meantime, their changes are loaded and the drafts are kept, to check and submit again. **Discard** drops all drafts.
- Once signed in, the page shows the texts as saved on Linguella, which can be newer than the ones the app was built with. Signed out, it shows the app's own texts again, and the drafts wait for the next sign-in.

Texts rendered with `t()` into attributes (`placeholder`, `title`, `aria-label`) are found by their text when hovered.

### Switching it on

Inline editing is chosen per build, so production builds for your users never contain it. Set `inline` in the Vite plugin (or in `withLinguella` for [Next 16](#next-16) and [Next 14](#next-14)), typically from an environment variable:

```sh
LINGUELLA_ENABLE_INLINE_EDITING=1 npm run build
```

Behind the scenes, the packages ship a plain and an inline entry, picked by the `linguella-inline` export condition, which the plugin only sets when `inline` is on.

### Connecting to your Linguella project

Without a `connection`, inline editing is inspect only: keys, popups and the language switch. To sign in and edit, pass `connection: { clientId, url }`:

- `clientId`: the 64-character client id from your project's settings on Linguella.
- `url`: `https://app.linguella.li`.

The build fails if either is mistyped.

Sign-in opens a popup (OAuth with PKCE) that returns to **`<your origin>/`**, for example `https://staging.example.com/`. Register that URL as a redirect URI on the project. It must load your app with its query string intact: if your server redirects `/` (for example to `/en`), keep the query string in the redirect, or sign-in can't complete.

### Where to deploy it

Deploy inline editing builds where your translators work, like a staging or preview environment, not to the public production site. Signed-in sessions, including the refresh token, are kept in the tab's `sessionStorage`, where any script running on the page could read them.

## Next 16

`@linguella/next` supports Next 16 with the App Router and Turbopack, Next's default bundler.

```sh
npm install @linguella/core @linguella/next
```

Wrap your config:

```ts
// next.config.ts
import { withLinguella } from '@linguella/next/config';

export default withLinguella(nextConfig, {
  inline: process.env.LINGUELLA_ENABLE_INLINE_EDITING === '1',
  connection: process.env.LINGUELLA_CLIENT_ID
    ? {
        clientId: process.env.LINGUELLA_CLIENT_ID,
        url: 'https://app.linguella.li',
      }
    : undefined,
});
```

Create the runtime in a module that only client components import:

```ts
// app/i18n.ts
export const { m, linguella } = createLinguella(i18next<AppMessages>(i18n));
```

Provide it from a client component, and use that in your root layout (a Server Component):

```tsx
// app/providers.tsx
'use client';

import { LinguellaProvider } from '@linguella/next';

import { linguella } from './i18n';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LinguellaProvider linguella={linguella}>{children}</LinguellaProvider>
  );
}
```

```tsx
// app/layout.tsx
<body>
  <Providers>{children}</Providers>
</body>
```

`<Message>` and `useI18n()` come from `@linguella/next` and are used in client components. They are `@linguella/react`'s, with the same API.

What `withLinguella` does:

- Without `inline`, nothing: it returns your config as is.
- With `inline`, aliases Linguella's inline entries into the **browser build only** (Turbopack has no custom export conditions). The server renders the plain messages, and until hydration has finished, `<Message>` and `t()` render plain text too, so the first browser render matches the server's HTML.
- Writes the connection to `node_modules/.cache/linguella/options.mjs`, where the browser build reads it.

Inline editing needs Turbopack: with `next build --webpack`, it stays off. Run `next` from your project's directory, which the aliases are relative to.

## Next 14

`@linguella/next14` supports Next 14 with the App Router, webpack (not `--turbo`) and React 18.

```sh
npm install @linguella/core @linguella/next14
```

Wrap your config:

```js
// next.config.mjs
import { withLinguella } from '@linguella/next14/config';

export default withLinguella(nextConfig, {
  inline: process.env.LINGUELLA_ENABLE_INLINE_EDITING === '1',
  connection: process.env.LINGUELLA_CLIENT_ID
    ? {
        clientId: process.env.LINGUELLA_CLIENT_ID,
        url: 'https://app.linguella.li',
      }
    : undefined,
});
```

Create the runtime in a module that only client components import:

```ts
// app/i18n.ts
export const { m, linguella } = createLinguella(i18next<AppMessages>(i18n));
```

Provide it from a client component, and use that in your root layout (a Server Component):

```tsx
// app/providers.tsx
'use client';

import { LinguellaProvider } from '@linguella/next14';

import { linguella } from './i18n';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LinguellaProvider linguella={linguella}>{children}</LinguellaProvider>
  );
}
```

```tsx
// app/layout.tsx
<body>
  <Providers>{children}</Providers>
</body>
```

`<Message>` and `useI18n()` come from `@linguella/next14`, with the same API as `@linguella/react`, and are used in client components.

What `withLinguella` does:

- Adds `@linguella/core`, `@linguella/overlay` and `@linguella/next14` to `transpilePackages`.
- With `inline`, picks the inline entries **in the browser build only**. The server renders the plain runtime, and until hydration has finished, `<Message>` and `t()` render plain text too, so the first browser render matches the server's HTML.
- Writes the connection to `node_modules/.cache/linguella/options.mjs`, where the browser build reads it.

## Known limitations

- **With Paraglide, change the locale through Linguella.** Use `setLocale` from `useI18n()` to switch without a page reload. Paraglide's own `setLocale()` reloads the page by default, and with `{ reload: false }` the components using Linguella don't re-render.
- **One runtime per app, created at module level.** On a server, that runtime and its i18n instance are shared by every request, so the server renders the locale the module was initialized with. Per-request locales on the server aren't supported yet.
- **Server Components** can't render messages yet: `<Message>` and `useI18n()` are used in client components.
- **Vite with server-side rendering** hasn't been tested with inline editing. `@linguella/react` renders plain text until hydrated, as in Next, which should keep hydration matching.
- **The edit card's variable hints use `{name}` syntax**, also for i18next's `{{name}}` and for ICU plurals, where they can warn about variables that are in fact used.
- **Only plain-text values can be edited.** Values that are objects in your translation files (nested keys) are shown as "Not plain text".

## Contributing

pnpm workspace with the packages in `packages/` and three demos in `examples/`: a Vite + React app using Paraglide, i18next and FormatJS, and a Next 16 and a Next 14 App Router app using i18next.

```sh
pnpm install
pnpm dev        # run the React example
pnpm build      # type-check + build the React example
pnpm typecheck  # type-check all packages
pnpm test       # run the unit tests
pnpm lint
pnpm format
```

Set `LINGUELLA_ENABLE_INLINE_EDITING=1` to enable inline editing in the examples. Add `LINGUELLA_CLIENT_ID` (and optionally `LINGUELLA_URL`) to sign in and edit against a Linguella project. Run the Next examples with `pnpm --filter linguella-example-next16 dev` or `pnpm --filter linguella-example-next14 dev`.

Inside the workspace, the packages resolve to their TypeScript source. Published packages ship the build in `dist/` (`pnpm build:packages`; `publishConfig` points `exports` and `imports` there).

`@linguella/core/internal` is what the framework and overlay packages share, including the headless inline editing runtime. It is not a stable API.

### Releasing

Run `pnpm changeset` to describe a change. On merge to `main`, the release workflow opens a "Version Packages" pull request; merging that publishes all `@linguella/*` packages to npm, at one shared version.

### Writing a framework package

A framework package only wires the runtime into the framework:

1. Take the `linguella` from `createLinguella()` and provide it through the framework's DI.
2. Re-render on `linguella.subscribe`, reading `linguella.getSnapshot()` (it follows the `useSyncExternalStore` contract).
3. Expose `t = linguella.t`, and render messages as `message(data)`.

Inline editing goes in a second entry, picked by the `linguella-inline` condition through a subpath import (see `#linguella-mode` in `packages/react/package.json`), so builds without it don't ship it:

1. Narrow the runtime with `isInlineRuntime()` from `@linguella/core/internal`.
2. With server rendering, render plain `message(data)` until hydration has finished, so the first browser render matches the server's HTML. The server only has the plain runtime.
3. Render each message as `runtime.textOf(message, data).text`:
   - wrap it in `<span data-linguella-message>`, adding `data-linguella-edited` when `edited`
   - register the element with `runtime.track(element, { message, data })`; it returns its cleanup
4. On mount, call `mountOverlay(runtime)` from a dynamic `import('@linguella/overlay')`, and call what it returns on unmount.

## License

[MIT](LICENSE)
