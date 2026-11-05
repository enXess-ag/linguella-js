# @linguella/vite

Vite plugin that switches Linguella's inline editing on for a build. Requires Vite 8.

```sh
npm install -D @linguella/vite
```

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

With `inline` off, the build contains none of the inline editing code. Deploy inline builds to staging or preview environments, not to your public production site.

**[Documentation](https://github.com/enXess-ag/linguella-js#readme)** · [Inline editing](https://github.com/enXess-ag/linguella-js#inline-editing)

## License

MIT
