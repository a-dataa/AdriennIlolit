---
name: Clerk testClerkAuth unblocks e2e signup tests
description: runTest's testClerkAuth flag programmatically signs in test users, bypassing Clerk's sign-up CAPTCHA that otherwise blocks scripted e2e flows.
---

Clerk-protected apps show a Cloudflare CAPTCHA on the real sign-up UI, which blocks a Playwright-driven `runTest` test plan that tries to click through actual sign-up form fields — the test reports "blocked" and the flow can never be scripted end-to-end this way.

**Why:** Passing `testClerkAuth: true` to `runTest` activates a programmatic-login capability for Clerk, letting the test plan use a `[Clerk Auth] Sign in as {firstName, lastName, email}` step instead of interacting with Clerk's UI. This fully signs in an arbitrary (test) user without touching the CAPTCHA-guarded form, so downstream auth-gated flows (dashboards, "my X" pages, create/edit permissions) can be exercised for real, not just inferred from code review.

**How to apply:** Whenever an e2e test involving login/signup on a Clerk app reports "blocked" due to CAPTCHA, don't accept that as the final verification result — retry with `testClerkAuth: true` and a `[Clerk Auth] Sign in as ...` step to get a real pass/fail signal before declaring a bug fixed.
