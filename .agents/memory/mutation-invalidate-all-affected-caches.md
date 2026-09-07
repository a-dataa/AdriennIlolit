---
name: Mutations must invalidate every cache they affect
description: When fixing a bug in how a page reads/queries data, also check the write-side mutations that change that same data — they often don't invalidate the newly-correct query key.
---

Fixing a "list doesn't show my item" bug by correcting which query key a page reads from is only half the fix. If a related edit/update mutation on a different page (e.g. an edit form) doesn't call `invalidateQueries` for that same query key, the list will still show stale data after an edit — the create path may work by coincidence (first load, no stale cache yet) while edits silently fail to refresh.

**Why:** This was caught only by a full e2e test (create → verify in list → edit → verify updated in list) run under `testClerkAuth`; a narrower test (create + list only) or code review of the read path alone would have missed it, because the read-side fix looked complete and self-consistent in isolation.

**How to apply:** After fixing any "data doesn't appear" bug rooted in a query key mismatch, grep for every mutation (`useUpdateX`, `useCreateX`, `useDeleteX`) that touches the same underlying resource, and confirm each one's `onSuccess` invalidates all query keys whose data it affects — not just the ones on the page where the mutation lives.
