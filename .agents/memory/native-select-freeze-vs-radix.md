---
name: Native HTML select felt "frozen" vs shadcn Radix Select
description: A custom-styled native <select> (appearance-none, custom Tailwind classes, disabled placeholder option) can appear unresponsive/frozen to real users even when Playwright doesn't reproduce it.
---

The Beauty registration form (`BeautyRegister.tsx`) used raw `<select>` elements styled with `appearance-none` + a manual `ChevronDown` overlay, while the rest of the app (e.g. `BeautyHome.tsx` filters) used the shadcn/ui Radix `Select`/`SelectTrigger`/`SelectContent`/`SelectItem` component. The user reported the county ("megye") dropdown freezing on the live site; an automated Playwright test did not clearly reproduce a hang (some flaky locator behavior was noted), but the underlying risk was real: custom-styled native selects with a `disabled` placeholder `<option value="">` can behave inconsistently across real browsers/mobile in ways sandboxed test browsers don't always surface.

**Why:** Silent, hard-to-reproduce "freeze" reports on a specific form control are a strong signal to prefer the app's established, already-battle-tested component (Radix Select) over a bespoke native-`<select>` styling, rather than trying to patch the native version further.

**How to apply:** When a native `<select>` is reported as unresponsive/frozen and the app already has a shadcn/Radix `Select` used elsewhere, replace it with that component for consistency and reliability instead of debugging the native element in isolation.
