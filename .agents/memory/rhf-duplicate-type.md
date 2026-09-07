---
name: react-hook-form duplicate type fix
description: How to avoid TS2719 "two different types with this name" in pnpm monorepo when using react-hook-form with zodResolver
---

In a pnpm monorepo, if a library like react-hook-form gets hoisted inconsistently, the same module can resolve to two structurally-identical-but-nominally-different types, and TypeScript raises TS2719 ("Two different types with this name exist, but they are unrelated").

**The rule:** Prefer letting generic type parameters be inferred from the resolver/schema instead of explicitly instantiating them (e.g. avoid `useForm<FormValues>(...)`). Let the library infer the shape from `zodResolver(schema)` instead.

**Why:** Explicit generic instantiation forces TypeScript to structurally match a concrete type against whichever copy of the library's internal types got resolved, which is where the duplicate-copy conflict surfaces. Inference sidesteps this because there's no user-supplied type to conflict with.

**How to apply:** If you hit TS2719 on a hoisted monorepo dependency's generic types, first check for a duplicate copy in the dependency graph (`pnpm why <package>`) before reaching for `any` — `any` sidesteps the symptom but should be a last resort, not the default pattern for every call site.
