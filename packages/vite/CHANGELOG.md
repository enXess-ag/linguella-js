# @linguella/vite

## 0.2.0

### Minor Changes

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - Fix FormatJS messages with date and boolean arguments, i18next regional languages (`en-US` with `en` resources), placeholders named like `Object` properties, and signing out on a transient token refresh error. `@linguella/vite` now requires Vite 8, the version it's tested with.

### Patch Changes

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - - New `@linguella/next` for Next 16 with the App Router and Turbopack: `withLinguella` for your config, and `@linguella/react`'s `LinguellaProvider`, `useI18n()` and `<Message>`.
  - `@linguella/react` renders plain text until hydrated, so inline editing works with server rendering.
  - `@linguella/core/config` holds what the build plugins share. The internal `#runtime` and `#mode` imports are now `#linguella-runtime` and `#linguella-mode`, so aliasing them can't catch an app's own imports.

- [#1](https://github.com/enXess-ag/linguella-js/pull/1) [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a) Thanks [@Benhatsdrauf](https://github.com/Benhatsdrauf)! - - Paraglide message ids now come from the keys of `m`, not from function names, which differ for keys like `checkout.title`. Inline builds no longer keep function names, and Next 14 inline builds are minified again.
  - `@linguella/react` renders on the server.
  - Submitting can't send twice, keeps drafts for locales whose file didn't load, and counts as submitted when only the reload after it fails.
  - Signing out shows the app's own texts again and survives a token refresh in progress. A refresh token rejected with a non-JSON response signs out too.
  - i18next locale changes made outside of Linguella are followed.
  - Inline editing's memory of `t()` texts is bounded, and a stale load error is cleared on sign-in.
  - A mistyped `connection` fails the build.
- Updated dependencies [[`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a), [`23f01c1`](https://github.com/enXess-ag/linguella-js/commit/23f01c158c460aa402d43bdcb55fb8509a28295a)]:
  - @linguella/core@0.2.0
