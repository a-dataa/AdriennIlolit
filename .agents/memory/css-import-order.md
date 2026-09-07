---
name: CSS @import order with PostCSS/Tailwind v4
description: @import url() must come before other @import statements in Tailwind v4 / PostCSS setup
---

In Tailwind v4 + PostCSS setup (used by the Vite react artifact):
- `@import url('https://...')` (Google Fonts, etc.) MUST come BEFORE `@import "tailwindcss"` and other PostCSS directives
- PostCSS error: `@import must precede all other statements (besides @charset or empty @layer)`

**Correct order:**
```css
@import url('https://fonts.googleapis.com/...');
@import "tailwindcss";
@import "tw-animate-css";
@plugin "@tailwindcss/typography";
```

**Why:** PostCSS processes @imports in order; the url() @import must be first.
