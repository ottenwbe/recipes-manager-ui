# AGENTS.md — recipes-manager-ui

React frontend for [recipes-manager](https://github.com/ottenwbe/recipes-manager). TypeScript + Vite 8 + MUI + Jest.

## Default branch

- `main` – default branch of this repo (tracks `origin/master`, the GitHub default).

## Commands

```sh
npm install          # install deps
npm run dev          # Vite dev server on :3000, proxies /api → localhost:8080
npm run build        # typecheck (tsc --noEmit) + vite build → dist/
npm run preview      # serve the production build
npm run lint         # ESLint flat config (eslint.config.js) — lints JS + TS/TSX (@typescript-eslint) + react-hooks
npm test             # Jest + jsdom (Babel: preset-env, preset-react automatic, preset-typescript)
npm run typecheck    # tsc --noEmit only
```

**Verification order:** `npm run lint` → `npm test` → `npm run build`

## Project structure

```
src/
├── api/                  # API layer — single source of truth for backend contracts (never fetch() outside here)
│   ├── types.ts          #   Recipe, RecipeComponent, response shapes (verified vs Go/Python backend)
│   ├── recipes.ts        #   typed fetch wrappers with runtime validation (CRUD + pictures + similar)
│   ├── auth.ts           #   Keycloak OIDC status/login helpers (backend stores HttpOnly cookies)
│   ├── sources.ts        #   recipe sources: list / connect (OAuth) / sync
│   └── index.ts          #   re-exports
├── components/
│   └── AppShell.tsx      # App shell: header, drawer, main, footer (no routing logic)
├── context/
│   └── RecipeCountContext.tsx  # { count, refresh } — badge count + refresh callback
├── common/
│   ├── components/       # reusable UI, one component per file: App.tsx (routing only), Home, Footer,
│   │                     #   PageHeader, Sources, Source, Account, Login, NotFoundPage, UseToken
│   ├── context/          # TextContext, TextContextProvider (i18n strings)
│   └── types.ts          # re-exports API types + UI extensions (Recipe, Ingredient, RecipeSource, ...)
├── features/
│   └── recipes/          # recipe feature, one component per file:
│       │                 #   Recipes (page), RecipeCard, RecipeChips, RecipeMenu, RandomRecipe,
│       │                 #   RecipeForm, RecipeEdit, RecipeDialog, RecipeUpdateDialog, RecipeAlerts, Ingredients, RecipeDescription
├── pages/                # index.tsx (lazy App), signup.tsx
├── styles/               # App.css, globals.css, Home.module.css, index.css
├── assets/               # logo.svg
└── index.tsx             # entry point
test/
├── api/recipes.test.ts   # API contract tests (28 total across 5 suites)
├── mocks/fileMock.js     # Jest stub for svg/png imports
└── *.test.*              # component/unit tests (js + ts/tsx)
```

## CI/CD

`.github/workflows/`:

- `node.js.yml` — on push to `master`/`feature/**`/`fix/**` and PRs to `master`: `npm ci` → `npm run build` → `npm test` on Node 26.x.
- `docker.yml` — manual (`workflow_dispatch`): multi-arch Docker build/push via `scripts/docker.sh`.
- `release.yml` — on tag push: builds and pushes the tagged Docker image.

## Testing

```sh
npm test                 # all suites (Jest + jsdom)
npx jest test/api        # single file/dir
npx jest -t "getAllRecipes"  # single test by name
```

- Setup: `jest.setup.js` (TextEncoder/TextDecoder + jest-dom), `jest.config.js` maps `@components`/`@context`/`@public` aliases and stubs image imports via `test/mocks/fileMock.js`.
- Component tests: mock `global.fetch`, render with `MemoryRouter`/`HashRouter` as needed.
- No coverage script yet — run `npx jest --coverage` locally.

## Architecture

- **Entry:** `src/index.tsx` → `src/pages/index.tsx` → lazy `App`
- **Routing only:** `src/common/components/App.tsx` wraps routes in `<AppShell>`
- **Shell:** `src/components/AppShell.tsx` owns layout + recipe count; provides `RecipeCountContext`
- **API layer:** all backend calls go through `src/api/` (`recipes.ts`, `auth.ts`, `sources.ts`) — never call `fetch()` directly in components
- **Features:** feature-specific code in `src/features/<name>/`; shared UI in `src/common/components/`

## Backend API contracts (verified)

| Endpoint | Response shape | Notes |
|----------|---------------|-------|
| `GET /api/v1/recipes-count` | bare number as string | `c.String()` in Go — parse with `parseInt` |
| `GET /api/v1/recipes` | `{ recipes: string[] }` | `RecipeList` struct |
| `GET /api/v1/recipes?name=&description=` | `{ recipes: string[] }` | search |
| `GET /api/v1/recipes/:id?servings=` | `Recipe` object directly | no envelope |
| `GET /api/v1/recipes-random` | `Recipe` object directly | no envelope |
| `DELETE /api/v1/recipes/:id` | 200 empty | |
| `GET /api/v1/recipes/:id/pictures/:name/` | `{ id, name, picture }` JSON | |
| `GET /api/v1/recommendation/:id/components` | `{ recipes: string[] }` | Python recommender |
| `GET /api/v1/auth/status` | `{ keycloakEnabled, authenticated }` | Auth status; tokens stored as HttpOnly cookies by backend |
| `GET /api/v1/auth/keycloak/login` | redirect (302) | Keycloak login; optional `?returnTo=` path |

## Gotchas

- Dev proxy: `vite.config.mjs` proxies `/api` → `http://localhost:8080` (backend must be running)
- Jest can't parse SVG imports — mapped to `test/mocks/fileMock.js` via `moduleNameMapper`
- `response.json() as T` is compile-time only; API layer adds runtime validators (`validateRecipe`, `validateRecipesResponse`)
- Helm ingress: `/api/v1/recommendation` → recommender; `/api`, `/swagger` → backend; `/` → UI
- Docker in this env is a Podman shim; push with `podman push --tls-verify=false`
- Auth: backend mediates the Keycloak OIDC flow (tokens stored as HttpOnly cookies); UI calls `getAuthStatus()` / `redirectToLogin()` from `src/api/auth.ts` and uses the legacy localStorage-based `useToken` from `src/common/components/UseToken.ts` – don't read auth cookies/token directly in components
- Path aliases: `@components/*`, `@context/*`, `@public/*` are wired in Vite/Jest/TS; `@src/*` is only declared in `jsconfig.json` and is not wired into Vite/Jest – use the `@components` style aliases
- ESLint lints TS/TSX via `@typescript-eslint` (flat config in `eslint.config.js`) — this requires `typescript < 7`; the lockfile pins 6.0.3. Run `npm ci` (never a drifted `npm install`) or the plugin throws "does not support TS 7.0"

## Conventions

- Components: PascalCase, **one component per file**, default export for pages; prefer function components + hooks over class components
- Types: API contracts in `src/api/types.ts`; UI extensions in `src/common/types.ts`
- Hooks: `useCallback` for functions passed to children/effects; don't overuse
- Commits: conventional style (`feat:`, `fix:`, `refactor:`, `chore:`, `test:`, `docs:`); branches `feature/**`, `fix/**` trigger CI

## PR quality checklist

1. `npm run lint` passes (TS + JS/TSX, react-hooks rules)
2. `npm test` passes (add/adjust tests for behavior changes)
3. `npm run build` passes (includes `tsc --noEmit` — strict, noUnusedLocals/Parameters)
4. No direct `fetch()` outside `src/api/`; API contract changes update the table above
5. New UI components get their own file
