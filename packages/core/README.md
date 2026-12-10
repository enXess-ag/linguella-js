# @linguella/core

Adapters and runtime for Linguella.

`@linguella/core` connects your i18n library to Linguella. It provides `createLinguella()`, adapters for Paraglide, i18next and FormatJS, and a custom adapter for other libraries. The runtime it creates is passed to a framework package: [`@linguella/react`](https://github.com/enXess-ag/linguella-js/tree/main/packages/react), [`@linguella/next`](https://github.com/enXess-ag/linguella-js/tree/main/packages/next) (Next 16) or [`@linguella/next14`](https://github.com/enXess-ag/linguella-js/tree/main/packages/next14).

## Installation

```sh
npm install @linguella/core
```

The i18next adapter requires `i18next` 23 or later, and the FormatJS adapter requires `@formatjs/intl` 6. Both are optional peer dependencies, so install only the one you use.

## Usage

Call `createLinguella()` once, at module level, with the adapter for your i18n library:

```ts
// src/i18n.ts
import { createLinguella } from '@linguella/core';
import { i18next } from '@linguella/core/adapters/i18next';

import i18n from './i18next'; // an initialized i18next instance

type ShopMessages = {
  cart_title: undefined;
  cart_items: { count: number };
};

export const { m, linguella } = createLinguella(i18next<ShopMessages>(i18n));
```

`m` holds your messages as functions that return the translated string:

```ts
m.cart_title(); // 'Cart'
m.cart_items({ count: 2 }); // '2 items'
```

Pass `linguella` to the provider of your framework package. In components, render `m.cart_items` with `<Message>` instead of calling it, so inline editing can identify the text.

## Adapters

Each adapter has its own entry point, so a bundle only contains the one in use.

### Paraglide

```ts
import { createLinguella } from '@linguella/core';
import { paraglide } from '@linguella/core/adapters/paraglide';

import * as runtime from './paraglide/runtime';

export const { linguella } = createLinguella(paraglide({ runtime }));
```

Pass the runtime that Paraglide JS 2 generates. Messages and their data are typed by Paraglide.

The adapter never sees `m`, so unused messages stay out of the bundle and Paraglide's unused-message check works. For inline editing, `@linguella/vite`, `@linguella/next` and `@linguella/next14` tag each message with its key at build time.

`createLinguella()` returns no `m` for Paraglide. In components, keep importing `m` from `./paraglide/messages`: Paraglide's tooling only recognizes that import.

Locale changes through Linguella call Paraglide's `setLocale()` with `{ reload: false }`, so the page doesn't reload.

> **Note:** Use `setLocale()` from `useI18n()` (or `linguella.setLocale()`) to switch without a page reload. Paraglide's own `setLocale()` reloads the page by default, and with `{ reload: false }` components using Linguella don't re-render.

### i18next

```ts
import { createLinguella } from '@linguella/core';
import { i18next } from '@linguella/core/adapters/i18next';

export const { m, linguella } = createLinguella(i18next<ShopMessages>(i18n));
```

Pass an initialized i18next instance, and describe its messages with a [schema](#typing-messages).

- The locales are the keys of `resources`, or `supportedLngs` when a backend loads the translations. Set one of them, or the list of locales is empty.
- The current locale is i18next's `resolvedLanguage`, so with `en` translations, `en-US` is reported as `en`.
- Locale changes made through i18next itself, such as `i18n.changeLanguage()` or a language detector, are picked up.
- Drafts are previewed with your `interpolation.prefix` and `suffix` (`{{name}}` by default).

> **Note:** Plural and context variants, such as `cart_items_one` and `cart_items_other`, can't be edited inline. The edit card shows them as "Has variants".

### FormatJS

```ts
import { createLinguella } from '@linguella/core';
import { formatjs } from '@linguella/core/adapters/formatjs';

import de from './messages/de.json';
import en from './messages/en.json';

export const { m, linguella } = createLinguella(
  formatjs<ShopMessages>({ messages: { en, de }, locale: 'en' }),
);
```

Pass the ICU messages per locale and the initial locale. The adapter creates a FormatJS `intl` instance per locale with `@formatjs/intl`, the engine behind react-intl. It doesn't read a react-intl `IntlProvider`.

Message data can contain strings, numbers, `bigint`s, booleans, dates, `null` and `undefined`. Rich-text functions such as `b: (chunks) => …` are ignored, since messages return strings.

> **Note:** The edit card's variable check expects simple `{name}` placeholders. For messages with `plural` or `select`, it can report variables as missing that the message does use.

### Custom

The custom adapter connects any library with a string-keyed `t(id, data)`:

```ts
import { createLinguella } from '@linguella/core';
import { custom } from '@linguella/core/adapters/custom';

export const { m, linguella } = createLinguella(
  custom<ShopMessages>({
    translate: (id, data) => myLib.t(id, data),
    translateIn: (id, data, locale) => myLib.t(id, data, { locale }),
    locales: ['en', 'de'],
    getLocale: () => myLib.locale,
    setLocale: (locale) => myLib.setLocale(locale),
  }),
);
```

`m.cart_items(data)` calls `translate('cart_items', data)`. See [`custom(options)`](#customsoptions) for all options.

## Typing messages

The i18next, FormatJS and custom adapters take a schema type that lists each message key with the data it takes:

```ts
type ShopMessages = {
  cart_title: undefined; // no data: m.cart_title()
  cart_items: { count: number }; // required: m.cart_items({ count: 2 })
  greeting: { name?: string }; // all optional: m.greeting() also works
};
```

To check the keys without typing every message, use `WeakMessageSchema`. It accepts any data, or none, for every key:

```ts
import type { WeakMessageSchema } from '@linguella/core';

import en from './messages/en.json';

type ShopMessages = WeakMessageSchema<keyof typeof en> & {
  cart_items: { count: number };
};
```

Intersect it with exact types, as above, to tighten messages one at a time.

## API

```ts
import { createLinguella } from '@linguella/core';
import { custom } from '@linguella/core/adapters/custom';
import { formatjs } from '@linguella/core/adapters/formatjs';
import { i18next } from '@linguella/core/adapters/i18next';
import { paraglide } from '@linguella/core/adapters/paraglide';
```

### `createLinguella(adapter)`

| Parameter | Type         | Description                        |
| --------- | ------------ | ---------------------------------- |
| `adapter` | `Adapter<M>` | The adapter for your i18n library. |

Returns: `{ m: M, linguella: Linguella }`, or `{ linguella: Linguella }` for Paraglide

Creates the runtime. Call it once, at module level, not inside a component.

### `linguella`

The runtime returned by `createLinguella()`. Framework packages use it to re-render. In app code, use it outside components:

| Property            | Type                                | Description                                                      |
| ------------------- | ----------------------------------- | ---------------------------------------------------------------- |
| `t(message, data?)` | `TranslateFn`                       | Renders a message as a string, like `t()` from `useI18n()`.      |
| `setLocale(locale)` | `(locale: string) => Promise<void>` | Changes the locale. Resolves once the i18n library has switched. |
| `getSnapshot()`     | `() => { locale: string }`          | Returns the current state, including the current locale.         |
| `subscribe(fn)`     | `(fn: () => void) => () => void`    | Calls `fn` on every change. Returns the unsubscribe function.    |
| `config`            | `LinguellaConfig`                   | The adapter's configuration, including `locales`.                |

### `paraglide({ runtime })`

| Parameter | Type               | Description                                                        |
| --------- | ------------------ | ------------------------------------------------------------------ |
| `runtime` | `ParaglideRuntime` | The generated runtime: `locales`, `getLocale()` and `setLocale()`. |

### `i18next<S>(i18n)`

| Parameter | Type   | Description                      |
| --------- | ------ | -------------------------------- |
| `i18n`    | `i18n` | An initialized i18next instance. |

`S` is the [message schema](#typing-messages).

### `formatjs<S>({ messages, locale })`

| Parameter  | Type                                     | Description                         |
| ---------- | ---------------------------------------- | ----------------------------------- |
| `messages` | `Record<string, Record<string, string>>` | ICU messages, by locale and by key. |
| `locale`   | `string`                                 | The initial locale.                 |

`S` is the [message schema](#typing-messages).

### `custom<S>(options)`

| Option            | Type                                        | Description                                                                                  |
| ----------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `translate`       | `(id, data) => string`                      | Renders a message in the current locale.                                                     |
| `translateIn`     | `(id, data, locale) => string`              | Optional. Renders a message in any locale, so inline editing can show every translation.     |
| `locales`         | `readonly string[]`                         | The available locales.                                                                       |
| `getLocale`       | `() => string`                              | Returns the current locale.                                                                  |
| `setLocale`       | `(locale: string) => void \| Promise<void>` | Changes the locale.                                                                          |
| `subscribeLocale` | `(listener: () => void) => void`            | Optional. Registers `listener`, to be called when the locale changes without `setLocale`.    |
| `formatDraft`     | `(template, data, locale) => string`        | Optional. Previews a draft with the message's data. Default: replaces `{name}` placeholders. |
| `variablesIn`     | `(template: string) => Set<string>`         | Optional. Returns the variables a draft uses. Default: finds `{name}` placeholders.          |

`S` is the [message schema](#typing-messages).

## Types

### `MessageSchema`

The type a schema must extend: an object type with a message key per property.

### `WeakMessageSchema<K>`

A schema in which every key in `K` takes optional data of any shape. Without `K`, any key is allowed.

### `WeakMessageData`

The data type of a message in `WeakMessageSchema`: `Record<string, unknown> | undefined`.

### `Messages<S>`

The type of `m` for the schema `S`.

### `Linguella`

The type of the runtime returned by `createLinguella()`.

### `Adapter<M>`

The type adapters return. `M` is the type of `m`.

### `AnyMessage`

Any message function.

### `TranslateFn`

The type of `t()`.

## Entry points

| Entry point                          | Contents                                                             |
| ------------------------------------ | -------------------------------------------------------------------- |
| `@linguella/core`                    | `createLinguella()` and the types.                                   |
| `@linguella/core/adapters/paraglide` | The Paraglide adapter.                                               |
| `@linguella/core/adapters/i18next`   | The i18next adapter.                                                 |
| `@linguella/core/adapters/formatjs`  | The FormatJS adapter.                                                |
| `@linguella/core/adapters/custom`    | The custom adapter.                                                  |
| `@linguella/core/config`             | The connection check shared by the build plugins.                    |
| `@linguella/core/internal`           | Shared by the Linguella packages. Not a stable API; don't import it. |

## License

MIT
