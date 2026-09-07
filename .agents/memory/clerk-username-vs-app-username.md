---
name: Clerk client username vs app DB username
description: Client-side Clerk user.username is often unset/different from the app's own generated username — never key "my data" queries off it.
---

Clerk's client-side `useUser().user.username` is only populated if the Clerk instance's sign-up flow explicitly collects a username. Many sign-up flows (standard `<SignUp />`, custom email/password forms) never set it, leaving it `null`/`undefined` even for fully registered users.

**Why:** The app's own backend sync route (`/auth/sync`) auto-generates a fallback username (e.g. from the email prefix) and persists it to the local `usersTable` when Clerk's username is missing. A frontend page that queries "my data" by re-reading `user.username` from Clerk (rather than the app's own user record) can end up with an empty/wrong key — the query gets disabled or hits the wrong username — even though the same user's data exists correctly in the DB under the generated username. This surfaced as: user creates a listing, sees it once via direct link, but it never appears on their own "my listings" dashboard, and the only edit entry point was on that dashboard, so editing became unreachable too.

**How to apply:** Any page that queries the authenticated user's own resources by username (or similar identifying field) should first fetch the app's own profile via its own `/me`-style endpoint (e.g. `useGetMe()`), and use that resolved value — not the raw Clerk client object — as the query key/param.
