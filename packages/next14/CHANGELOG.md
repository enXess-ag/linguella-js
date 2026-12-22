# @linguella/next14

## 0.4.2

### Patch Changes

- Updated dependencies [[`a115d08`](https://github.com/enXess-ag/linguella-js/commit/a115d08ace1aeea815c82ed939a394b4886ad86b)]:
  - @linguella/core@0.4.2
  - @linguella/overlay@0.4.2

## 0.4.1

### Patch Changes

- Updated dependencies [[`dddac75`](https://github.com/enXess-ag/linguella-js/commit/dddac75a4a021df6a73eaa8b21055d1218164d9b)]:
  - @linguella/overlay@0.4.1
  - @linguella/core@0.4.1

## 0.4.0

### Minor Changes

- [`0ef660e`](https://github.com/enXess-ag/linguella-js/commit/0ef660e46131523a7f9a2179fad34e45e591229f) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - `paraglide()` no longer takes `messages`: pass only `runtime`. Handing over all of `m` kept every message in the bundle and turned off Paraglide's unused-message check. With `inline`, the Vite and Next.js integrations now tag Paraglide's messages with their keys instead.

### Patch Changes

- Updated dependencies [[`777c3cb`](https://github.com/enXess-ag/linguella-js/commit/777c3cb098937f0c26501fb66910375271235c0b), [`189e732`](https://github.com/enXess-ag/linguella-js/commit/189e73262c5d197f88e71fe7ea9a9aa25c72e3fb), [`0ef660e`](https://github.com/enXess-ag/linguella-js/commit/0ef660e46131523a7f9a2179fad34e45e591229f)]:
  - @linguella/core@0.4.0
  - @linguella/overlay@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [[`cac0293`](https://github.com/enXess-ag/linguella-js/commit/cac0293ac93cf9f9749e1337e4d317cfd97eb0d9), [`b4dac1e`](https://github.com/enXess-ag/linguella-js/commit/b4dac1ee7db58685846db963c0260960076e5e60), [`b4dac1e`](https://github.com/enXess-ag/linguella-js/commit/b4dac1ee7db58685846db963c0260960076e5e60), [`9acb48d`](https://github.com/enXess-ag/linguella-js/commit/9acb48df76eb83d0625b1a8323aca630568fae1b)]:
  - @linguella/core@0.3.0
  - @linguella/overlay@0.3.0

## 0.2.0

### Minor Changes

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - - `@linguella/core` is now a peer dependency of `@linguella/react`, `@linguella/next` and `@linguella/next14`, so they share your app's copy. Install it next to them, as the docs already say.
  - Messages with optional data (`{ count: number } | undefined`) can be used with `t()` and `<Message>` without data. Keys that can't be messages (`then`, `constructor`, …) are a type error instead of a crash.
  - The edit card doesn't offer to edit keys that only exist as variants (i18next plurals and contexts), nor messages without an id, and a failed load can be retried.
  - The sign-in popup handling only reacts on `/`, so the app's own OAuth popups keep working.
  - `withLinguella` only writes its options file with inline editing on, and only when it changed, so `next start` works on a read-only `node_modules`.

### Patch Changes

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - `<Message>` follows locale changes in builds without inline editing, also when no component above it uses `useI18n()`. It now throws outside a `LinguellaProvider`, like `useI18n()`.

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - Builds with and without inline editing no longer share webpack's cache. Switching `inline` between builds failed with "Reading from virtual:linguella/options is not handled", or built without inline editing, until `.next/cache` was deleted.

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - - Paraglide message ids now come from the keys of `m`, not from function names, which differ for keys like `checkout.title`. Inline builds no longer keep function names, and Next 14 inline builds are minified again.
  - `@linguella/react` renders on the server.
  - Submitting can't send twice, keeps drafts for locales whose file didn't load, and counts as submitted when only the reload after it fails.
  - Signing out shows the app's own texts again and survives a token refresh in progress. A refresh token rejected with a non-JSON response signs out too.
  - i18next locale changes made outside of Linguella are followed.
  - Inline editing's memory of `t()` texts is bounded, and a stale load error is cleared on sign-in.
  - A mistyped `connection` fails the build.
- Updated dependencies [[`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a)]:
  - @linguella/core@0.2.0
  - @linguella/overlay@0.2.0
