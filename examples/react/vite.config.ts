import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { linguella } from '@linguella/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const clientId = env['LINGUELLA_CLIENT_ID'] ?? '';
  const url = env['LINGUELLA_URL'] ?? '';

  return {
    plugins: [
      paraglideVitePlugin({
        emitTsDeclarations: true,
        project: './project.inlang',
        outdir: './src/paraglide',
      }),
      // The overlay renders with Preact, which React Refresh must leave alone.
      react({ exclude: /packages\/overlay\//u }),
      linguella({
        inline: env['LINGUELLA_ENABLE_INLINE_EDITING'] === '1',
        // Optional: enables signing in and editing against a Linguella project.
        connection:
          clientId === ''
            ? undefined
            : {
                clientId,
                url: url === '' ? 'https://linguella.enxess.li' : url,
              },
      }),
    ],
  };
});
