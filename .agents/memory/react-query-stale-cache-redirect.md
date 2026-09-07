---
name: React Query cache across sibling pages causing redirect bounce
description: A query cached as empty/null on one page can cause a sibling page's "redirect if missing" guard to bounce the user right back, even though the underlying data now exists.
---

Pattern: Page A fetches `useGetX(key)` and finds nothing (e.g. no profile yet), so it shows a "create X" form. On successful creation, Page A calls `setLocation("/dashboard")`. Page B (`/dashboard`) also calls `useGetX(key)` with the *same* query key, and has a guard like `if (!loading && !data) setLocation("/create")`.

If Page A's create mutation does not invalidate that query key, Page B's `useQuery` serves the previously-cached empty result (subject to `staleTime`) instead of refetching, its guard fires, and the user is bounced straight back to the create page — even though the record now exists in the DB and the create request itself succeeded (verify via server logs / DB, not just observed UI behavior).

**Why:** query caching is keyed by query key regardless of which page reads it; a create/register mutation that changes the answer to "does X exist for me" must invalidate every cache entry keyed on that identity, not just refetch its own local state.

**How to apply:** after any mutation that changes the existence/shape of a resource gated by a "redirect if missing" pattern elsewhere in the app, explicitly call `queryClient.invalidateQueries({ queryKey: getGetXQueryKey(...) })` before navigating away. Don't assume navigation alone will force a refetch.
