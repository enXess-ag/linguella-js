# @linguella/react

React 19 bindings for Linguella: `LinguellaProvider`, `useI18n()` and `<Message>`.

```sh
npm install @linguella/core @linguella/react
```

```tsx
import { LinguellaProvider, Message, useI18n } from '@linguella/react';

import { linguella, m } from './i18n'; // from createLinguella()

<LinguellaProvider linguella={linguella}>
  <App />
</LinguellaProvider>;

// In a component:
const { t, locale, locales, setLocale } = useI18n();
<Message message={m.cart_items} data={{ count: 2 }} />;
<input placeholder={t(m.search)} />;
```

Use `<Message>` for text on the page and `t()` for attributes. For inline editing, add [`@linguella/vite`](https://www.npmjs.com/package/@linguella/vite).

**[Documentation](https://github.com/enXess-ag/linguella-js#readme)** · [Getting started](https://github.com/enXess-ag/linguella-js#getting-started-react--vite) · [API](https://github.com/enXess-ag/linguella-js#api)

## License

MIT
