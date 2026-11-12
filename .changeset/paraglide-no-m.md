---
'@linguella/core': patch
---

`createLinguella(paraglide(…))` returns only `linguella`, no `m`. Import `m` from your generated `./paraglide/messages` instead: Paraglide's tooling only recognizes that import.
