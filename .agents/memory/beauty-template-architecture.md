---
name: Beauty template system architecture
description: How the beauty provider profile/booking visual templates are structured (colors-driven, not per-template Tailwind classes)
---

The 10 named beauty templates (Sunset Glow, Ocean Vibes, Minimalist Chic, Pastel Dream, Luxury Gold, Forest Retreat, Cosmic Dream, Peach Vibes, Vintage Garden, Neon City) are defined as data (id, name, primaryColor, secondaryColor, accentColor, optional bgImage, style) in `templateConfig.ts`, not as separate hardcoded layout/Tailwind-class variants.

A single shared `GlassProfile`-style rendering path (glass card, gradient text, gradient buttons, blurred backdrop) consumes these color values via inline styles/CSS custom properties, applied consistently across the public profile page and the booking page.

**Why:** the previous design had 4 distinct hardcoded layout components (Centered/Sidebar/Split/Magazine) which didn't map to the user's actual 10-template color-driven spec and reference HTML mockup; a single parameterized layout scales much better to N color themes than N layout components.

**How to apply:** when adding/adjusting a template, only touch `templateConfig.ts` (and `glassStyles.ts`/`TemplateBackdrop.tsx` helpers if a new visual primitive is needed) — do not add new one-off layout components per template.
