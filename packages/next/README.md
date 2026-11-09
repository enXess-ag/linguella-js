# @linguella/next

Linguella for Next 16: App Router, Turbopack. `withLinguella` for your Next config, and `LinguellaProvider`, `useI18n()` and `<Message>` from [`@linguella/react`](https://www.npmjs.com/package/@linguella/react).

```sh
npm install @linguella/core @linguella/next
```

```ts
// next.config.ts
import { withLinguella } from '@linguella/next/config';

export default withLinguella(nextConfig, {
  inline: process.env.LINGUELLA_ENABLE_INLINE_EDITING === '1',
  connection: { clientId, url }, // optional: enables signing in and editing
});
```

```tsx
// app/providers.tsx
'use client';

import { LinguellaProvider } from '@linguella/next';

import { linguella } from './i18n'; // from createLinguella(), imported by client components only

export function Providers({ children }) {
  return (
    <LinguellaProvider linguella={linguella}>{children}</LinguellaProvider>
  );
}
```

For Next 14, use [`@linguella/next14`](https://www.npmjs.com/package/@linguella/next14).

**[Documentation](https://github.com/enXess-ag/linguella-js#next-16)** · [Inline editing](https://github.com/enXess-ag/linguella-js#inline-editing) · [Known limitations](https://github.com/enXess-ag/linguella-js#known-limitations)

## License

MIT
