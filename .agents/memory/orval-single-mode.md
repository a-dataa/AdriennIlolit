---
name: Orval single-mode quirks
description: mode:"single" behavior and array vs paginated response shape pitfalls
---

**Mode "single" does NOT regenerate index.ts:**
- When orval zod output uses `mode: "single"`, it writes to `generated/api.ts` but does NOT regenerate `src/index.ts`
- Keep `lib/api-zod/src/index.ts` as just `export * from "./generated/api"` and never let orval touch it
- The `schemas: { path: ... }` key causes `*Params` name collisions — omit it

**Array vs paginated response shapes (frontend hooks):**
- `useGetFeaturedListings` → returns `GetFeaturedListingsResponseItem[]` (flat array, NOT `{items, total}`)
- `useGetSimilarListings` → returns `GetSimilarListingsResponseItem[]` (flat array)
- `useGetUserReviews` → also returns flat array per the generated type
- Do NOT access `.items` on these — they are direct arrays
- Paginated endpoints (listings, favorites, transactions, conversations) DO return `{items, total, page, totalPages}`

**queryKey required with enabled:**
- When passing `enabled` in query options, MUST also pass `queryKey`:
  `{ query: { enabled: !!x, queryKey: getGetXQueryKey(x) } }`

**Why:** Orval generates types from the OpenAPI spec shape; mismatch between backend response and spec causes runtime errors even if TS compiles.
