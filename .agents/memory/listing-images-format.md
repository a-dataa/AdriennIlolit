---
name: Listing images format mismatch
description: A schema/server mismatch on the images field shape caused 500s on listing creation
---

## Rule
When an OpenAPI spec defines a field as one shape (e.g. `string[]`) but a handler was written assuming a richer shape (e.g. `{url, alt}[]`), accept both shapes at the handler boundary rather than assuming callers always match the spec exactly.

**Why:** Contract-first codegen only enforces the shape at compile time for generated clients; it does not stop a handwritten server handler from silently assuming a different shape, which surfaces as a runtime 500 instead of a type error.

**How to apply:** When adding or changing a field that mixes primitive and object representations across spec/frontend/backend, verify all three call sites agree before shipping, and prefer normalizing at the server boundary (accept either shape) over trusting the spec alone.

## Client-side variant: mobile app crash

`Listing.images` items are always `ListingImage` objects (`{id, url, thumbnail, alt, order}`) per the OpenAPI spec, never plain strings. The Expo mobile app (`lolit-mobile`) had several screens typed `images: string[]` and did `source={{ uri: images[0] }}`, passing the whole object as the URI. This crashed the *entire* app on web with `TypeError: str.startsWith is not a function` deep inside expo-image's `isThumbhashString` (via `useThumbhash`/`useImageHashes`) — a non-string truthy `uri` isn't caught by expo-image's internal `source?.uri || ''` guard. The web app (`artifacts/loloit`) already did this correctly via `listing.images?.[0]?.url`.

**How to apply:** Always extract `.url` (fall back to `.thumbnail`) before using a listing image as a source — never assume the array holds plain strings. `lolit-mobile` has a shared helper `getImageUrl()` in `artifacts/lolit-mobile/utils/imageUrl.ts` for this. Beauty-domain image fields (`profileImageUrl`, `BeautyPortfolioItem.imageUrl`, `avatarUrl`) are plain strings and unaffected.
