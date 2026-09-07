---
name: Beauty register web/mobile parity
description: The Beauty provider registration screen exists as two separate implementations (web + mobile) that must be kept in sync.
---

`artifacts/loloit/src/pages/beauty/BeautyRegister.tsx` (web, wouter route `/beauty/register`) and `artifacts/lolit-mobile/app/beauty/register.tsx` (Expo Router) are independent React implementations of the same registration flow — no shared component.

**Why:** A back-button UX fix was applied to the mobile file first; the web file was easy to miss since both live under a `beauty/register.tsx`-like name but in different artifacts, and there's no compiler link between them.

**How to apply:** Any UX/behavior fix requested for "the beauty registration page" (or similarly the dashboard, which also has separate web `BeautyDashboard.tsx` and mobile `dashboard.tsx` implementations) should be checked against both artifacts, not just the one first found via search.
