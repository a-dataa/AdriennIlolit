---
name: Clerk React v6 auth components
description: @clerk/react v6 doesn't export SignedIn/SignedOut — use Show component instead
---

In `@clerk/react` v6 (confirmed v6.11.2):
- `SignedIn` and `SignedOut` are NOT exported — TypeScript error: `'@clerk/react' has no exported member named 'SignedIn'`
- Use `Show` component instead: `<Show when="signed-in">` / `<Show when="signed-out">`
- `afterSignOutUrl` prop does NOT exist on `UserButton` in this version — just use `<UserButton />`
- `publishableKeyFromHost` can be imported from `@clerk/shared/keys` (server) or `@clerk/react/internal` (client, check availability)

**Why:** Breaking API change between Clerk v5 and v6 — component names changed.

**How to apply:** Whenever adding Clerk conditional rendering in React components, use `Show` not `SignedIn`/`SignedOut`.
