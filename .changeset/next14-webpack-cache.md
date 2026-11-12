---
'@linguella/next14': patch
---

Builds with and without inline editing no longer share webpack's cache. Switching `inline` between builds failed with "Reading from virtual:linguella/options is not handled", or built without inline editing, until `.next/cache` was deleted.
