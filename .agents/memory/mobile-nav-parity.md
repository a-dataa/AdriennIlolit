---
name: Mobile bottom nav vs desktop header nav parity
description: Loloit's Layout.tsx has two independent navigation components; links must be added to both to stay in sync
---

`artifacts/loloit/src/components/layout/Layout.tsx` renders two completely separate navigation UIs:
- `DesktopNav` — a sticky header with a text link list, shown via `hidden md:block`.
- `MobileNav` — a fixed bottom tab bar with icon+label items, shown via `md:hidden`, driven by its own `links` array.

They do not share a single source-of-truth link list. Adding a top-level nav destination (e.g. a `/beauty` link) to `DesktopNav` does NOT make it appear on mobile, and vice versa — it must be added to `MobileNav`'s `links` array too, with a matching icon.

**Why:** a user reported not being able to reach the Beauty section from a phone; the desktop header nav had the link but the mobile bottom bar's separate `links` array did not.

**How to apply:** whenever adding/removing/renaming a primary navigation destination, check both `DesktopNav` and `MobileNav` in the same file and update both.
