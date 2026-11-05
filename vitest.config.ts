import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/src/**/*.test.ts'],
    // The inline runtime reads `window` and `sessionStorage`.
    environment: 'happy-dom',
  },
});
