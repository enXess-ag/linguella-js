---
'@linguella/core': patch
'@linguella/overlay': patch
---

Hand the sign-in result from the popup to the page over a `BroadcastChannel` instead of `window.opener`, so sign-in works when the host site or the Linguella sign-in pages send `Cross-Origin-Opener-Policy`. Since a closed sign-in window can no longer be detected, the sign-in button stays enabled while waiting and restarts the sign-in.
