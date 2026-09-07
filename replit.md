# Lolit – Magyar Piactér

Lolit egy magyar Vinted-szerű második kézből árulós piactér alkalmazás, ahol felhasználók használt tárgyakat adhatnak és vehetnek. Az "Ilolit" a vevővédelmi program neve — soha ne használj "vevőbiztosítás" vagy "buyer protection" szavakat.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API szerver (8080 port, /api előtag)
- `pnpm --filter @workspace/loloit run dev` — Frontend (Vite React, / elérési út)
- `pnpm run typecheck` — teljes typecheck minden csomagban
- `pnpm run build` — typecheck + build
- `pnpm --filter @workspace/api-spec run codegen` — OpenAPI spec → hookök és Zod sémák újragenerálása
- `pnpm --filter @workspace/db run push` — DB séma push (csak fejlesztésben)
- Kategória seed: `scripts/node_modules/.bin/tsx scripts/src/seed-categories.ts` (workspace gyökérből)
- Required env: `DATABASE_URL`, `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + Clerk auth (`@clerk/express`)
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, wouter, Framer Motion
- Auth: Clerk (whitelabel, proxy middleware, `@clerk/react` v6 — használj `Show` komponenst `SignedIn`/`SignedOut` helyett)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (OpenAPI spec → React Query hooks + Zod sémák)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API forrástól (source of truth)
- `lib/api-spec/orval.config.ts` — Orval codegen konfig (mode: "single", nincs külön schemas kulcs)
- `lib/api-zod/src/index.ts` — csak `export * from "./generated/api"` (ne módosítsd!)
- `lib/api-client-react/src/generated/api.ts` — generált hookök (ne szerkeszd kézzel)
- `lib/db/src/schema/` — Drizzle ORM sémák (users, categories, listings, favorites, conversations, transactions, reviews, notifications)
- `artifacts/api-server/src/routes/` — Express route fájlok
- `artifacts/api-server/src/middlewares/clerkProxyMiddleware.ts` — Clerk proxy
- `artifacts/loloit/src/pages/` — React oldalak
- `artifacts/loloit/src/components/` — Közös komponensek (layout, shared, ui)
- `artifacts/loloit/src/index.css` — CSS téma (brand színek, Tailwind v4 setup)
- `scripts/src/seed-categories.ts` — 14 kategória seed script

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → React Query hooks + Zod; a séma a forrástól
- Clerk auth proxy: a frontend auth kérések az API serveren keresztül mennek (CLERK_PROXY_PATH), így csak egy domain kell
- Orval zod output: `mode: "single"` egy nagy generált fájlba — elkerüli a `*Params` névütközéseket
- `@clerk/react` v6 — a `SignedIn`/`SignedOut` exportok nem léteznek; a `Show` komponenst kell használni (`when="signed-in"/"signed-out"`)
- Kategória ikon: emoji string a DB-ben, nem SVG — egyszerű és i18n-barát
- Ilolit díj számítás: 5% az árból, min. 200 Ft, max. 5000 Ft

## Product

Loloit egy közösségi piactér ahol:
- Felhasználók hirdethetnek és vásárolhatnak (14 kategóriában)
- Ilolit vevővédelem minden vásárlásnál (opcionális, de alapból be van kapcsolva)
- Üzenetküldés az eladó-vevő között
- Értékelések és csillag-pontszám
- Dashboard: saját hirdetések, kedvencek, tranzakciók
- Bejelentkezés Clerk-en keresztül

## Brand Colors

- Primary (Loloit purple): #7C5BF0
- Secondary (amber): #F59E0B
- Ilolit (green): #10B981
- Background: #FAFAFA, Foreground: #1F2937
- Font: Inter

## User preferences

_Populate as you build._

## Gotchas

- A Clerk `@clerk/react` v6-ban `Show` komponens van `SignedIn`/`SignedOut` helyett — `when` prop: "signed-in" | "signed-out"
- `afterSignOutUrl` nem létezik a `UserButton`-on ebben a verzióban
- Az Orval `mode: "single"` esetén az `api-zod/src/index.ts`-t NEM regenerálja — kézzel kell megtartani
- `lib/db` típusok: minden sémaváltozás után `pnpm run typecheck:libs` kell
- CSS `@import url(...)` a Tailwind és egyéb `@import`-ok ELÉ kell (PostCSS sorrend)
- Kategória seed: `scripts/node_modules/.bin/tsx` workspace gyökérből fut
- Similar/Featured listings API arrays-t ad vissza (nem paginated object), reviews is array
- `useGetX(params, { query: { enabled: !!x, queryKey: getGetXQueryKey(x) } })` — a `queryKey` kötelező az `enabled` mellé

## Pointers

- `pnpm-workspace` skill: workspace struktúra, TypeScript setup, package részletek
- `clerk-auth` skill: Clerk setup és testreszabás
