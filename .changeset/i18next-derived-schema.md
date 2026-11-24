---
'@linguella/core': minor
---

The i18next adapter now reads the message schema from i18next's `CustomTypeOptions` when you don't pass one: `i18next(i18n)` checks keys, and also checks placeholders for resources typed as literals. Adds support for i18next 27's typed `t`.
