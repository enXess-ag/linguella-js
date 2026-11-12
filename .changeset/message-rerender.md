---
'@linguella/react': patch
'@linguella/next14': patch
---

`<Message>` follows locale changes in builds without inline editing, also when no component above it uses `useI18n()`. It now throws outside a `LinguellaProvider`, like `useI18n()`.
