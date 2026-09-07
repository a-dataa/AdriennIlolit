---
name: DB lib rebuild needed after schema changes
description: After adding tables to lib/db/src/schema, must rebuild libs before leaf artifacts can see them
---

After adding new tables/exports to `lib/db/src/schema/`:
1. Run `pnpm run typecheck:libs` to rebuild the composite lib declarations
2. Without this, leaf artifacts (api-server) get `TS2305: Module '@workspace/db' has no exported member 'newTable'`
3. The error message also shows `DrizzleTypeError<"Seems like the schema generic is missing">` which is a false signal — the real issue is stale declarations

**Why:** `lib/db` is a composite lib that emits declarations to `.tsbuildinfo`. The leaf artifact's tsserver uses the cached `.d.ts`, not the source.

**How to apply:** Any time you add a new schema table export, immediately run `pnpm run typecheck:libs` before working on api-server routes.
