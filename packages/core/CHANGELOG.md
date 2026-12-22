# @linguella/core

## 0.4.2

### Patch Changes

- [#8](https://github.com/enXess-ag/linguella-js/pull/8) [`a115d08`](https://github.com/enXess-ag/linguella-js/commit/a115d08ace1aeea815c82ed939a394b4886ad86b) Thanks [@thekatze](https://github.com/thekatze)! - Hand the sign-in result from the popup to the page over a `BroadcastChannel` instead of `window.opener`, so sign-in works when the host site or the Linguella sign-in pages send `Cross-Origin-Opener-Policy`. Since a closed sign-in window can no longer be detected, the sign-in button stays enabled while waiting and restarts the sign-in.

## 0.4.1

No changes in this release.

## 0.4.0

### Minor Changes

- [`0ef660e`](https://github.com/enXess-ag/linguella-js/commit/0ef660e46131523a7f9a2179fad34e45e591229f) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - `paraglide()` no longer takes `messages`: pass only `runtime`. Handing over all of `m` kept every message in the bundle and turned off Paraglide's unused-message check. With `inline`, the Vite and Next.js integrations now tag Paraglide's messages with their keys instead.

### Patch Changes

- [`777c3cb`](https://github.com/enXess-ag/linguella-js/commit/777c3cb098937f0c26501fb66910375271235c0b) Thanks [@thekatze](https://github.com/thekatze)! - Inline editing talks to the renamed catalog API: the project's `catalog`, drafts submitted to `/catalog` as `messages`, and the `catalog:write` scope.

- [`189e732`](https://github.com/enXess-ag/linguella-js/commit/189e73262c5d197f88e71fe7ea9a9aa25c72e3fb) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - Inline editing works with Linguella's drafts again: it asks for the `draft:create` and `draft:push:self` scopes, saves edits as a new draft, and pushes all of your saved drafts as one change. The page shows your own saved drafts on top of the project's texts; other people's appear once they're pushed. Sign in again after updating.

## 0.3.0

### Minor Changes

- [`cac0293`](https://github.com/enXess-ag/linguella-js/commit/cac0293ac93cf9f9749e1337e4d317cfd97eb0d9) Thanks [@thekatze](https://github.com/thekatze)! - The i18next adapter now reads the message schema from i18next's `CustomTypeOptions` when you don't pass one: `i18next(i18n)` checks keys, and also checks placeholders for resources typed as literals. Adds support for i18next 27's typed `t`.

- [`b4dac1e`](https://github.com/enXess-ag/linguella-js/commit/b4dac1ee7db58685846db963c0260960076e5e60) Thanks [@thekatze](https://github.com/thekatze)! - Inline editing saves to the new `/translations` request body, `{ immediate_push, drafts }`.
  The Submit button is now **Save drafts**, with a **Save and push** option a dropdown that pushes the changes right away.
  Getting translations now also gets the current unpushed drafts.
  Signing in now also asks for the `provider:push` scope.

### Patch Changes

- [`9acb48d`](https://github.com/enXess-ag/linguella-js/commit/9acb48df76eb83d0625b1a8323aca630568fae1b) Thanks [@thekatze](https://github.com/thekatze)! - update dependencies

## 0.2.0

### Minor Changes

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - - New `@linguella/next` for Next 16 with the App Router and Turbopack: `withLinguella` for your config, and `@linguella/react`'s `LinguellaProvider`, `useI18n()` and `<Message>`.
  - `@linguella/react` renders plain text until hydrated, so inline editing works with server rendering.
  - `@linguella/core/config` holds what the build plugins share. The internal `#runtime` and `#mode` imports are now `#linguella-runtime` and `#linguella-mode`, so aliasing them can't catch an app's own imports.

### Patch Changes

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - Inline editing talks to the current Linguella API: `/api/v1/oauth/token`, and the project's translations under `/api/v1/orgs/…`. Signing in, loading and submitting failed against it before.

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - The adapter entry points no longer re-export `Messages`, `MessageSchema`, `WeakMessageData` and `WeakMessageSchema`; import them from `@linguella/core`.

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - `createLinguella(paraglide(…))` returns only `linguella`, no `m`. Import `m` from your generated `./paraglide/messages` instead: Paraglide's tooling only recognizes that import.

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - Fix FormatJS messages with date and boolean arguments, i18next regional languages (`en-US` with `en` resources), placeholders named like `Object` properties, and signing out on a transient token refresh error. `@linguella/vite` now requires Vite 8, the version it's tested with.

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
