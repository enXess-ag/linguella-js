# @linguella/next14

Linguella for Next.js 14.

`@linguella/next14` adds Linguella to Next.js 14 apps that use the App Router. It provides `withLinguella()` for your Next config, which enables inline editing, and `LinguellaProvider`, `useI18n()` and `<Message>` for React 18, with the same API as [`@linguella/react`](https://github.com/enXess-ag/linguella-js/tree/main/packages/react).

Requires Next.js 14 with webpack, its default bundler, and React 18 (18.2 or later). For Next.js 16, use [`@linguella/next`](https://github.com/enXess-ag/linguella-js/tree/main/packages/next).

## Installation

```sh
npm install @linguella/core @linguella/next14
```

## Usage

Wrap your Next config with `withLinguella()`. Next.js 14 doesn't support `next.config.ts`, so use `next.config.mjs` or `next.config.js`:

```js
// next.config.mjs
import { withLinguella } from '@linguella/next14/config';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // your config
};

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

Create the runtime with the adapter for your i18n library. Import this module from Client Components only, since the runtime holds browser state:

```ts
// app/i18n.ts
import { createLinguella } from '@linguella/core';
import { i18next } from '@linguella/core/adapters/i18next';

import i18n from './i18next'; // an initialized i18next instance

type ShopMessages = {
  cart_title: undefined;
  cart_items: { count: number };
};

export const { m, linguella } = createLinguella(i18next<ShopMessages>(i18n));
```

See [`@linguella/core`](https://github.com/enXess-ag/linguella-js/tree/main/packages/core) for the other adapters and for typing messages.

Provide the runtime from a Client Component:

```tsx
// app/providers.tsx
'use client';

import { LinguellaProvider } from '@linguella/next14';
import type { ReactNode } from 'react';

import { linguella } from './i18n';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <LinguellaProvider linguella={linguella}>{children}</LinguellaProvider>
  );
}
```

Use it in the root layout:

```tsx
// app/layout.tsx
import type { ReactNode } from 'react';

import { Providers } from './providers';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

Render messages in Client Components:

```tsx
// app/cart.tsx
'use client';

import { Message } from '@linguella/next14';

import { m } from './i18n';

export function Cart({ count }: { count: number }) {
  return (
    <h2>
      <Message message={m.cart_items} data={{ count }} />
    </h2>
  );
}
```

`<Message>`, `useI18n()` and their behavior are documented in [`@linguella/react`](https://github.com/enXess-ag/linguella-js/tree/main/packages/react#usage).

### Inline editing

Build with inline editing:

```sh
LINGUELLA_ENABLE_INLINE_EDITING=1 npx next build
```

With `inline`, `withLinguella()` switches the browser bundle to the inline editing entry points of the Linguella packages. The server keeps rendering plain text, and the browser renders the same plain text until hydration has finished, so the HTML matches.

The connection is written to `node_modules/.cache/linguella/options.mjs`, where the browser bundle reads it.

> **Note:** Inline editing requires webpack. With `next dev --turbo`, the app runs without it.

### Connecting to a Linguella project

Without `connection`, inline editing can only inspect the page: show message keys and translations, and switch the locale. With `connection`, translators can also sign in, edit texts and submit their changes to the Linguella project.

- `clientId` is the client id from the project's settings on Linguella, 64 hexadecimal characters.
- `url` is the address of Linguella, `https://app.linguella.li`.

The build fails if either one is malformed.

Sign-in opens a popup and returns to `<your origin>/`, for example `https://staging.example.com/`. Register that URL as a redirect URI on the Linguella project.

> **Note:** The redirect URI must load your app with its query string intact. If `/` redirects, for example to `/en` in middleware, keep the query string in the redirect, or sign-in can't complete.

### Deployment

Deploy builds with inline editing to environments for translators, such as staging or preview deployments, and build the public production site without it.

> **Note:** The sign-in session, including its refresh token, is stored in the tab's `sessionStorage`, where any script on the page can read it.

### Limitations

- `<Message>` and `useI18n()` work in Client Components only. Server Components can't render messages through Linguella yet.
- The runtime is created once per module, so on the server, every request shares it and its i18n instance. Per-request locales on the server aren't supported yet.

## API

```js
import { withLinguella } from '@linguella/next14/config';
import { LinguellaProvider, Message, useI18n } from '@linguella/next14';
```

### `withLinguella(nextConfig, options?)`

| Parameter    | Type         | Description          |
| ------------ | ------------ | -------------------- |
| `nextConfig` | `NextConfig` | Your Next config.    |
| `options`    | see below    | Linguella's options. |

| Option       | Type                                | Default     | Description                                             |
| ------------ | ----------------------------------- | ----------- | ------------------------------------------------------- |
| `inline`     | `boolean`                           | `false`     | Builds the browser bundle with inline editing.          |
| `connection` | `{ clientId: string, url: string }` | `undefined` | The Linguella project to sign in to. Requires `inline`. |

Returns: `NextConfig`

Adds `@linguella/core`, `@linguella/overlay` and `@linguella/next14` to `transpilePackages`. Its `webpack` function calls yours, and with `inline`, switches the browser build to the inline editing entry points.

### `LinguellaProvider`, `Message`, `useI18n()`

Client Components and a hook with the same API as in `@linguella/react`. See its [API](https://github.com/enXess-ag/linguella-js/tree/main/packages/react#api).

## License

MIT
