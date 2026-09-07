---
name: Seed script runner in this workspace
description: How to run TypeScript seed scripts that import @workspace/* packages
---

To run a TypeScript seed script that imports `@workspace/db` or other workspace packages:

```bash
# From workspace root:
scripts/node_modules/.bin/tsx path/to/seed-script.ts
```

**Does NOT work:**
- `npx tsx script.ts` — tsx not in global npm cache
- `pnpm exec tsx script.ts` — no tsx in root devDeps  
- `node --import=tsx/esm script.ts` — tsx not in api-server deps
- `cd scripts && pnpm exec tsx ../script.ts` — wrong working dir for db connection

**Why:** tsx is a devDependency of `@workspace/scripts` only. The scripts package's node_modules has it available. The DATABASE_URL env var is picked up from the environment automatically.

**How to apply:** Put seed scripts anywhere in the monorepo, run them with `scripts/node_modules/.bin/tsx <path>` from workspace root.
