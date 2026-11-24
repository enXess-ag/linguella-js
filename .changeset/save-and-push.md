---
'@linguella/core': minor
'@linguella/overlay': minor
---

Inline editing saves to the new `/translations` request body, `{ immediate_push, drafts }`.
The Submit button is now **Save drafts**, with a **Save and push** option a dropdown that pushes the changes right away.
Getting translations now also gets the current unpushed drafts.
Signing in now also asks for the `provider:push` scope.
