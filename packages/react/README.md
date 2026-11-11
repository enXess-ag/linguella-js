# @linguella/react

React bindings for Linguella.

`@linguella/react` renders the messages of your i18n library (Paraglide, i18next, FormatJS or a custom one) through Linguella. In builds with inline editing, translators can click a text on the page, edit it in place and submit the change to your [Linguella](https://app.linguella.li) project.

Requires React 19.

## Installation

```sh
npm install @linguella/core @linguella/react
```

For inline editing with Vite, also install [`@linguella/vite`](https://github.com/enXess-ag/linguella-js/tree/main/packages/vite). For Next.js, use [`@linguella/next`](https://github.com/enXess-ag/linguella-js/tree/main/packages/next) (Next 16) or [`@linguella/next14`](https://github.com/enXess-ag/linguella-js/tree/main/packages/next14) instead. Both export the same API as this package.

## Usage

Create the runtime once, at module level, with the adapter for your i18n library:

```ts
// src/i18n.ts
import { createLinguella } from '@linguella/core';
import { i18next } from '@linguella/core/adapters/i18next';

import i18n from './i18next'; // an initialized i18next instance

type ShopMessages = {
  cart_title: undefined;
  cart_items: { count: number };
  search_placeholder: undefined;
};

export const { m, linguella } = createLinguella(i18next<ShopMessages>(i18n));
```

See [`@linguella/core`](https://github.com/enXess-ag/linguella-js/tree/main/packages/core) for the other adapters and for typing messages.

Wrap your app in `LinguellaProvider`:

```tsx
// src/main.tsx
import { LinguellaProvider } from '@linguella/react';
import { createRoot } from 'react-dom/client';

import { App } from './App';
import { linguella } from './i18n';

createRoot(document.getElementById('root')!).render(
  <LinguellaProvider linguella={linguella}>
    <App />
  </LinguellaProvider>,
);
```

Render messages with `<Message>`, and use `t()` where a string is required:

```tsx
// src/Cart.tsx
import { Message, useI18n } from '@linguella/react';

import { m } from './i18n';

export function Cart({ items }: { items: CartItem[] }) {
  const { t } = useI18n();

  return (
    <section>
      <h2>
        <Message message={m.cart_title} />
      </h2>
      <p>
        <Message message={m.cart_items} data={{ count: items.length }} />
      </p>
      <input type="search" placeholder={t(m.search_placeholder)} />
    </section>
  );
}
```

### Choosing between `<Message>` and `t()`

Use `<Message>` for text content and `t()` for attributes such as `placeholder`, `title` and `aria-label`, or anywhere else a string is required.

Both render the same text. With inline editing, `<Message>` wraps its text in a `<span data-linguella-message>` so the overlay can identify the message. Strings from `t()` are only identified in the `placeholder`, `aria-label` and `title` attributes of the control under the pointer.

> **Note:** Text rendered as `{t(m.key)}` in markup can't be selected for editing. Use `<Message>` instead.

### Switching the locale

Use `setLocale()` from `useI18n()`:

```tsx
function LanguagePicker() {
  const { locale, locales, setLocale } = useI18n();

  return (
    <select value={locale} onChange={(e) => void setLocale(e.target.value)}>
      {locales.map((l) => (
        <option key={l}>{l}</option>
      ))}
    </select>
  );
}
```

With i18next, locale changes made through i18next itself (`i18n.changeLanguage()`, a language detector) are picked up as well.

> **Note:** With Paraglide, use `setLocale()` from `useI18n()` to switch without a page reload. Paraglide's own `setLocale()` reloads the page by default, and with `{ reload: false }` components don't re-render.

### Inline editing

Inline editing is enabled per build, with the `inline` option of [`@linguella/vite`](https://github.com/enXess-ag/linguella-js/tree/main/packages/vite). Components don't need any changes.

```ts
// vite.config.ts
import { linguella } from '@linguella/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react(),
    linguella({ inline: process.env.LINGUELLA_ENABLE_INLINE_EDITING === '1' }),
  ],
});
```

Builds without `inline` contain none of the inline editing code, and `<Message>` renders plain text with no wrapping element. With `inline`, `LinguellaProvider` loads the editing overlay after the first render.

> **Note:** The `<span>` around each message exists only in builds with inline editing. Check styles that depend on bare text nodes, such as `:empty` or `:only-child`, in such a build.

With server-side rendering, messages render as plain text until hydration has finished, so the first client render matches the server HTML. SSR with Vite has not been tested in a real app yet.

## API

```ts
import { LinguellaProvider, Message, useI18n } from '@linguella/react';
```

## Components

### `LinguellaProvider`

| Prop        | Type        | Description                           |
| ----------- | ----------- | ------------------------------------- |
| `linguella` | `Linguella` | The runtime from `createLinguella()`. |
| `children`  | `ReactNode` |                                       |

Provides the runtime to `useI18n()` and `<Message>`. Components using them re-render when the locale changes, and with inline editing, when drafts, the texts saved on Linguella or the "Show keys" setting change.

### `Message`

| Prop      | Type                       | Description                                         |
| --------- | -------------------------- | --------------------------------------------------- |
| `message` | message function           | A message from `m`.                                 |
| `data`    | the message's data, if any | Required, optional or not allowed, per the message. |

Renders the message as text. Accepts no other props.

> **Note:** Message functions that don't come from `m` render, but can't be edited inline, since their key is unknown.

## Hooks

### `useI18n()`

Returns: `{ t, locale, locales, setLocale }`

| Property            | Type                                | Description                                                      |
| ------------------- | ----------------------------------- | ---------------------------------------------------------------- |
| `t(message, data?)` | `string`                            | Renders a message as a string.                                   |
| `locale`            | `string`                            | The current locale, as reported by the i18n library.             |
| `locales`           | `readonly string[]`                 | The available locales, from the i18n library's configuration.    |
| `setLocale(locale)` | `(locale: string) => Promise<void>` | Changes the locale. Resolves once the i18n library has switched. |

`useI18n()` and `<Message>` throw when used outside a `LinguellaProvider`.

## Types

### `MessageProps<F>`

The props of `<Message>` for the message `F`.

### `MessageComponent`

The type of `<Message>`.

## License

MIT
