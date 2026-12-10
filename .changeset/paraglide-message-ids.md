---
'@linguella/core': minor
'@linguella/vite': minor
'@linguella/next': minor
'@linguella/next14': minor
---

`paraglide()` no longer takes `messages`: pass only `runtime`. Handing over all of `m` kept every message in the bundle and turned off Paraglide's unused-message check. With `inline`, the Vite and Next.js integrations now tag Paraglide's messages with their keys instead.
