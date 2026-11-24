# @linguella/overlay

## 0.3.0

### Minor Changes

- [`b4dac1e`](https://github.com/enXess-ag/linguella-js/commit/b4dac1ee7db58685846db963c0260960076e5e60) Thanks [@thekatze](https://github.com/thekatze)! - Inline editing saves to the new `/translations` request body, `{ immediate_push, drafts }`.
  The Submit button is now **Save drafts**, with a **Save and push** option a dropdown that pushes the changes right away.
  Getting translations now also gets the current unpushed drafts.
  Signing in now also asks for the `provider:push` scope.

### Patch Changes

- [`b4dac1e`](https://github.com/enXess-ag/linguella-js/commit/b4dac1ee7db58685846db963c0260960076e5e60) Thanks [@thekatze](https://github.com/thekatze)! - The panel shows when a saved draft isn't pushed yet, and users with the `provider:push` scope can push it from there.

- [`9acb48d`](https://github.com/enXess-ag/linguella-js/commit/9acb48df76eb83d0625b1a8323aca630568fae1b) Thanks [@thekatze](https://github.com/thekatze)! - update dependencies
- Updated dependencies [[`cac0293`](https://github.com/enXess-ag/linguella-js/commit/cac0293ac93cf9f9749e1337e4d317cfd97eb0d9), [`b4dac1e`](https://github.com/enXess-ag/linguella-js/commit/b4dac1ee7db58685846db963c0260960076e5e60), [`9acb48d`](https://github.com/enXess-ag/linguella-js/commit/9acb48df76eb83d0625b1a8323aca630568fae1b)]:
  - @linguella/core@0.3.0

## 0.2.0

### Patch Changes

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - - `@linguella/core` is now a peer dependency of `@linguella/react`, `@linguella/next` and `@linguella/next14`, so they share your app's copy. Install it next to them, as the docs already say.
  - Messages with optional data (`{ count: number } | undefined`) can be used with `t()` and `<Message>` without data. Keys that can't be messages (`then`, `constructor`, …) are a type error instead of a crash.
  - The edit card doesn't offer to edit keys that only exist as variants (i18next plurals and contexts), nor messages without an id, and a failed load can be retried.
  - The sign-in popup handling only reacts on `/`, so the app's own OAuth popups keep working.
  - `withLinguella` only writes its options file with inline editing on, and only when it changed, so `next start` works on a read-only `node_modules`.

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - - Paraglide message ids now come from the keys of `m`, not from function names, which differ for keys like `checkout.title`. Inline builds no longer keep function names, and Next 14 inline builds are minified again.
  - `@linguella/react` renders on the server.
  - Submitting can't send twice, keeps drafts for locales whose file didn't load, and counts as submitted when only the reload after it fails.
  - Signing out shows the app's own texts again and survives a token refresh in progress. A refresh token rejected with a non-JSON response signs out too.
  - i18next locale changes made outside of Linguella are followed.
  - Inline editing's memory of `t()` texts is bounded, and a stale load error is cleared on sign-in.
  - A mistyped `connection` fails the build.
- Updated dependencies [[`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a)]:
  - @linguella/core@0.2.0
