---
'@linguella/core': patch
'@linguella/react': patch
'@linguella/next14': patch
'@linguella/overlay': patch
'@linguella/vite': patch
---

- Paraglide message ids now come from the keys of `m`, not from function names, which differ for keys like `checkout.title`. Inline builds no longer keep function names, and Next 14 inline builds are minified again.
- `@linguella/react` renders on the server.
- Submitting can't send twice, keeps drafts for locales whose file didn't load, and counts as submitted when only the reload after it fails.
- Signing out shows the app's own texts again and survives a token refresh in progress. A refresh token rejected with a non-JSON response signs out too.
- i18next locale changes made outside of Linguella are followed.
- Inline editing's memory of `t()` texts is bounded, and a stale load error is cleared on sign-in.
- A mistyped `connection` fails the build.
