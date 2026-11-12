---
'@linguella/next': minor
'@linguella/react': minor
'@linguella/core': minor
'@linguella/vite': patch
---

- New `@linguella/next` for Next 16 with the App Router and Turbopack: `withLinguella` for your config, and `@linguella/react`'s `LinguellaProvider`, `useI18n()` and `<Message>`.
- `@linguella/react` renders plain text until hydrated, so inline editing works with server rendering.
- `@linguella/core/config` holds what the build plugins share. The internal `#runtime` and `#mode` imports are now `#linguella-runtime` and `#linguella-mode`, so aliasing them can't catch an app's own imports.
