---
name: queryKey required with enabled
description: Orval-generated hooks require queryKey when enabled is passed — TypeScript enforces this.
---

**The rule:** When using `enabled` in a query options object for Orval-generated hooks, `queryKey` is also required.

```ts
// ✅ Correct
useGetMyBids({ query: { enabled: tab === "bids", queryKey: getGetMyBidsQueryKey() } });

// ❌ Wrong — TS2741 missing queryKey
useGetMyBids({ query: { enabled: tab === "bids" } });
```

**Why:** The generated `UseQueryOptions` type enforces `queryKey` at compile time when `enabled` is present.

**How to apply:** Always import and pass the matching `getGet*QueryKey()` helper alongside `enabled`. The key helpers are typically exported as `getGet<OperationId>QueryKey(params?)`.
