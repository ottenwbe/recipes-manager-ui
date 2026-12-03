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
npm run test:coverage  # jest --coverage with floor thresholds (statements 20 / branches 10 / functions 15 / lines 20; current ~22/14/20/22)
npm run audit        # security gate: fails on moderate+ vulnerabilities (npm audit --audit-level=moderate)
npm run typecheck    # tsc --noEmit only
```

**Verification order:** `npm run lint` → `npm run audit` → `npm run test:coverage` → `npm run build`

CI (`node.js.yml`) runs exactly these gates plus **hadolint** on the Dockerfile (`hadolint-action@v3.5.0`, warnings fail, DL3025 ignored) and an amd64 docker-image build on PRs.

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

- `node.js.yml` — on push to `master`/`feature/**`/`fix/**` and PRs to `master`: `npm ci` → `npm run lint` → `npm run audit` (moderate+ fails) → `npm run build` → `npm run test:coverage` (floor thresholds) → hadolint Dockerfile lint → on PRs also the amd64 Docker image build (`--skip-validation`).
- `docker.yml` — manual (`workflow_dispatch`): amd64-only Docker build/push via `scripts/docker.sh`.
- `release.yml` — on tag push: builds/pushes the tagged amd64 Docker image and creates the GitHub release (changelog via `release-changelog-builder-action`, config `.github/config/release-config.yml`).

Docker builds are **amd64-only** (native to the runner) — no QEMU, no buildx multi-arch, no arm64 (`scripts/docker.sh` has no `--multi` anymore).

Pinned action versions (verify publish date ≥ 4 days before bumping): `actions/checkout@v7.0.1`, `actions/setup-node@v7.1.0`, `docker/login-action@v4.8.0`, `mikepenz/release-changelog-builder-action@v6.5.0`, `actions/create-release@v1.1.4`.

`.github/dependabot.yml` opens weekly npm + github-actions update PRs.

## Dependency policy (supply chain)

- **4-day rule for direct dependencies:** only use direct deps published ≥ 4 days ago. When bumping, pin too-new direct deps to the newest ≥4-day-old version (exact pin in `package.json`, e.g. `"vite": "8.4.0"` instead of `^8.4.0` while 8.4.1 is < 4 days old).
- **Security overrides:** `overrides` in `package.json` force `glob`/`minimatch` to the patched lines (`glob@14.0.6`, `minimatch@11.0.9` — fixes GHSA-g3hv-75wg-m249 / GHSA-qxr8-q827-836c, DoS via glob-pattern amplification, dev-only transitive via jest/eslint). Run `npm audit` — target: 0 vulnerabilities.
- **`typescript` stays on 6.x** (`^6.0.3`): `@typescript-eslint` v8 throws on TS ≥ 7 ("does not support TS 7.0"). Never let node_modules drift from the lockfile — always `npm ci`.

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
