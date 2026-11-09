# @linguella/next14

Linguella for Next 14: App Router, webpack (not `--turbo`), React 18. Same `LinguellaProvider`, `useI18n()` and `<Message>` as [`@linguella/react`](https://www.npmjs.com/package/@linguella/react), plus `withLinguella` for your Next config. For Next 16, use [`@linguella/next`](https://www.npmjs.com/package/@linguella/next).

```sh
npm install @linguella/core @linguella/next14
```

```js
// next.config.mjs
import { withLinguella } from '@linguella/next14/config';

export default withLinguella(nextConfig, {
  inline: process.env.LINGUELLA_ENABLE_INLINE_EDITING === '1',
  connection: { clientId, url }, // optional: enables signing in and editing
});
```

```tsx
// app/providers.tsx
'use client';

import { LinguellaProvider } from '@linguella/next14';

import { linguella } from './i18n'; // from createLinguella(), imported by client components only

export function Providers({ children }) {
  return (
    <LinguellaProvider linguella={linguella}>{children}</LinguellaProvider>
  );
}
```

**[Documentation](https://github.com/enXess-ag/linguella-js#next-14)** · [Inline editing](https://github.com/enXess-ag/linguella-js#inline-editing) · [Known limitations](https://github.com/enXess-ag/linguella-js#known-limitations)

## License

MIT
