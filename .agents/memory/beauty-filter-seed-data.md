---
name: Beauty provider filter perceived as broken
description: User reported region/service filters "not working" on Beauty Lolit search; root cause was insufficient seed data, not a code bug.
---

The region and serviceType query filters in the beauty providers list endpoint and both web/mobile UIs were implemented correctly. With only a single seeded provider row, any filter selection either matched (list unchanged) or didn't match (empty state) — both technically correct, but a user casually toggling filters against one row can easily perceive this as "filtering doesn't work" since nothing visibly narrows down.

**Why:** Debugging by code review alone can pass when the actual defect is data-shape (not enough variety to demonstrate behavior). An automated UI test against the single seeded row also "passed" while still not reflecting the user's real complaint.

**How to apply:** When a filter/search feature is reported as broken but code review and API curl tests look correct, check how much seed data exists across the dimensions being filtered (e.g. distinct regions, distinct service types). If there's only one or very few rows, seed more varied data before concluding there's no bug — then re-verify filtering end-to-end (both API and UI) with the expanded dataset.

Also watch for constant/enum drift: when adding new seed rows, use the exact `value` strings from the shared constants list (e.g. `beautyConstants.ts` service type values), not free-form guesses like "haj"/"szakall" — mismatched values silently fail to match any filter option.
