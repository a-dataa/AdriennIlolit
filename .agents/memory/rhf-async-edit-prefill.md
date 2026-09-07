---
name: React Hook Form async edit-form prefill
description: useForm's defaultValues are captured once at mount; if fetched via async query, edit forms render blank until you use RHF's `values` option instead.
---

`useForm({ defaultValues: {...listing} })` only reads `defaultValues` on the initial render. If the source data (e.g. `useQuery`/generated `useGetX` hook) is still loading at mount, the form locks in empty/default field values and does not update once the fetch resolves — even though the component re-renders with the loaded data.

**Why:** This is a common trap on "edit" pages/forms driven by a fetched record — the page looks like it loaded fine, but every field is blank or reset to a default, making the form appear broken or "can't edit" even though the record loads correctly. It's easy to miss because the same form component works fine for a "create" flow (no async data), so the bug only reproduces on edit.

**How to apply:** For any RHF form whose initial values are (or ever will be) sourced from an async fetch, use React Hook Form's `values` option instead of `defaultValues` alone — RHF re-syncs the form whenever `values` changes (e.g. once the query resolves), keeping `defaultValues` only for the create/empty-state case. Gate `values` on both "is edit mode" and "data has loaded" so create-mode isn't affected.
