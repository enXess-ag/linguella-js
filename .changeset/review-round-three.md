---
'@linguella/core': patch
'@linguella/react': minor
'@linguella/next': minor
'@linguella/next14': minor
'@linguella/overlay': patch
---

- `@linguella/core` is now a peer dependency of `@linguella/react`, `@linguella/next` and `@linguella/next14`, so they share your app's copy. Install it next to them, as the docs already say.
- Messages with optional data (`{ count: number } | undefined`) can be used with `t()` and `<Message>` without data. Keys that can't be messages (`then`, `constructor`, …) are a type error instead of a crash.
- The edit card doesn't offer to edit keys that only exist as variants (i18next plurals and contexts), nor messages without an id, and a failed load can be retried.
- The sign-in popup handling only reacts on `/`, so the app's own OAuth popups keep working.
- `withLinguella` only writes its options file with inline editing on, and only when it changed, so `next start` works on a read-only `node_modules`.
