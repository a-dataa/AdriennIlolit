---
name: Clerk user-sync race on first mutation
description: A newly signed-in user's first authenticated write can fail with 401/"User not found" if it races the app-wide Clerk-to-DB user-sync call.
---

If the app syncs Clerk identity into a local `users` table via a fire-and-forget mutation triggered on sign-in (e.g. a root-level effect calling a `/auth/sync`-style endpoint), any other authenticated mutation fired shortly after sign-in can reach the server before that sync completes. The server-side handler for the second mutation looks up the local user row by Clerk ID, finds nothing yet, and returns 401/404 even though the request is otherwise valid.

This is easy to miss manually (humans pause between sign-in and the next action) but shows up reliably under fast/automated flows (e.g. Playwright-driven e2e tests) — the form appears to silently fail with no error toast if the calling code has no `onError` handler.

**Why:** the global sync effect only fires the mutation; it does not block navigation or other API calls on its completion.

**How to apply:** for any page reachable immediately after first sign-in that performs its own authenticated write (e.g. a "become a provider" / "complete your profile" registration form), don't rely on the global sync having finished. Either await your own idempotent call to the same sync endpoint before the page's real mutation, or otherwise gate the action on sync completion. Always attach `onError` (toast) handling to first-write mutations so failures are visible instead of silent.
