# @linguella/vite

Vite plugin for Linguella inline editing.

`@linguella/vite` enables inline editing in a Vite build. With it, the Linguella packages switch to their inline editing entry points, which add the [editing overlay](https://github.com/enXess-ag/linguella-js/tree/main/packages/overlay) to the page. Without it, or with `inline` off, a build contains none of the inline editing code.

Requires Vite 8. Server-side rendering with inline editing has not been tested yet. Use it with [`@linguella/react`](https://github.com/enXess-ag/linguella-js/tree/main/packages/react).

## Installation

```sh
npm install -D @linguella/vite
```

## Usage

Add the plugin to your Vite config, and enable `inline` from an environment variable:

```ts
// vite.config.ts
import { linguella } from '@linguella/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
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

Build with inline editing:

```sh
LINGUELLA_ENABLE_INLINE_EDITING=1 npm run build
```

Without `LINGUELLA_ENABLE_INLINE_EDITING`, the same config builds the app without inline editing.

### Connecting to a Linguella project

Without `connection`, inline editing can only inspect the page: show message keys and translations, and switch the locale. With `connection`, translators can also sign in, edit texts and submit their changes to the Linguella project.

- `clientId` is the client id from the project's settings on Linguella, 64 hexadecimal characters.
- `url` is the address of Linguella, `https://app.linguella.li`.

The build fails if either one is malformed.

Sign-in opens a popup and returns to `<your origin>/`, for example `https://staging.example.com/`. Register that URL as a redirect URI on the Linguella project.

> **Note:** The redirect URI must load your app with its query string intact. If your server redirects `/`, for example to `/en`, keep the query string in the redirect, or sign-in can't complete.

### Deployment

Deploy builds with inline editing to environments for translators, such as staging or preview deployments, and build the public production site without it.

> **Note:** The sign-in session, including its refresh token, is stored in the tab's `sessionStorage`, where any script on the page can read it.

## API

```ts
import { linguella } from '@linguella/vite';
```

### `linguella(options?)`

| Option       | Type                                | Default     | Description                                             |
| ------------ | ----------------------------------- | ----------- | ------------------------------------------------------- |
| `inline`     | `boolean`                           | `false`     | Builds with inline editing.                             |
| `connection` | `{ clientId: string, url: string }` | `undefined` | The Linguella project to sign in to. Requires `inline`. |

Returns: `Plugin`

With `inline`, the plugin adds the `linguella-inline` resolve condition and excludes the Linguella packages from dependency pre-bundling.

## License

MIT
