# @linguella/core

Connects your app's i18n library to Linguella: `createLinguella()` and one adapter per library.

```sh
npm install @linguella/core
```

```ts
import { createLinguella } from '@linguella/core';
import { i18next } from '@linguella/core/adapters/i18next';

export const { m, linguella } = createLinguella(i18next<AppMessages>(i18n));
```

| Entry point                          | For                                                       |
| ------------------------------------ | --------------------------------------------------------- |
| `@linguella/core/adapters/paraglide` | Paraglide JS 2                                            |
| `@linguella/core/adapters/i18next`   | i18next 23 or later (peer dependency)                     |
| `@linguella/core/adapters/formatjs`  | `@formatjs/intl` 6, react-intl's engine (peer dependency) |
| `@linguella/core/adapters/custom`    | Any library with a string-keyed `t(id, data)`             |

Hand `linguella` to a framework package: [`@linguella/react`](https://www.npmjs.com/package/@linguella/react), [`@linguella/next`](https://www.npmjs.com/package/@linguella/next) (Next 16) or [`@linguella/next14`](https://www.npmjs.com/package/@linguella/next14).

`@linguella/core/internal` is shared by the Linguella packages and is not a stable API.

**[Documentation](https://github.com/enXess-ag/linguella-js#readme)** · [Adapters](https://github.com/enXess-ag/linguella-js#adapters) · [Typing your messages](https://github.com/enXess-ag/linguella-js#typing-your-messages)

## License

MIT
