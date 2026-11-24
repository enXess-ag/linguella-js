# @linguella/next

## 0.3.0

### Patch Changes

- [`9acb48d`](https://github.com/enXess-ag/linguella-js/commit/9acb48df76eb83d0625b1a8323aca630568fae1b) Thanks [@thekatze](https://github.com/thekatze)! - update dependencies
- Updated dependencies [[`cac0293`](https://github.com/enXess-ag/linguella-js/commit/cac0293ac93cf9f9749e1337e4d317cfd97eb0d9), [`b4dac1e`](https://github.com/enXess-ag/linguella-js/commit/b4dac1ee7db58685846db963c0260960076e5e60), [`9acb48d`](https://github.com/enXess-ag/linguella-js/commit/9acb48df76eb83d0625b1a8323aca630568fae1b)]:
  - @linguella/core@0.3.0
  - @linguella/react@0.3.0

## 0.2.0

### Minor Changes

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - - New `@linguella/next` for Next 16 with the App Router and Turbopack: `withLinguella` for your config, and `@linguella/react`'s `LinguellaProvider`, `useI18n()` and `<Message>`.
  - `@linguella/react` renders plain text until hydrated, so inline editing works with server rendering.
  - `@linguella/core/config` holds what the build plugins share. The internal `#runtime` and `#mode` imports are now `#linguella-runtime` and `#linguella-mode`, so aliasing them can't catch an app's own imports.

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - - `@linguella/core` is now a peer dependency of `@linguella/react`, `@linguella/next` and `@linguella/next14`, so they share your app's copy. Install it next to them, as the docs already say.
  - Messages with optional data (`{ count: number } | undefined`) can be used with `t()` and `<Message>` without data. Keys that can't be messages (`then`, `constructor`, …) are a type error instead of a crash.
  - The edit card doesn't offer to edit keys that only exist as variants (i18next plurals and contexts), nor messages without an id, and a failed load can be retried.
  - The sign-in popup handling only reacts on `/`, so the app's own OAuth popups keep working.
  - `withLinguella` only writes its options file with inline editing on, and only when it changed, so `next start` works on a read-only `node_modules`.

### Patch Changes

- Updated dependencies [[`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a)]:
  - @linguella/core@0.2.0
  - @linguella/react@0.2.0
