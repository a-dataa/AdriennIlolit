---
name: Beauty inline booking + merged provider calendar
description: Public profile embeds booking (no separate /book page); provider dashboard merges schedule + bookings into one calendar tab.
---

Beauty vertical booking UX decisions (post-feedback redesign):

- The public provider profile page (`BeautyProviderProfile.tsx`) must NOT link out to a separate booking page. Each service is an expandable accordion row that reveals an inline calendar + time-slot grid + notes + submit, all on the same page/URL. The old `/beauty/:id/book/:serviceId` route now just redirects back to `/beauty/:id` for old deep links.
- The provider dashboard must NOT split the calendar/schedule editor and the bookings list into separate tabs — users perceive that as fragmented. They're merged into one "Naptár" tab: a visual month calendar (dot-marks days with bookings) + a bookings list for the selected day, with the recurring weekly schedule editor tucked into a collapsible section below (not its own tab).

**Why:** Direct user feedback said splitting booking into a separate page, and splitting the admin calendar/schedule/bookings across tabs, felt disjointed and required too much navigation for a simple task.

**How to apply:** When adding new booking-like flows to this app, default to inline/embedded interaction on the primary page rather than a dedicated sub-page or extra tab, unless the flow is genuinely a distinct multi-step process.
