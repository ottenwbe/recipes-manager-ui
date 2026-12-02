# Feature Plan: Account Information View via Account Menu Entry

## Overview

As a customer of the Recipes Manager, I want to see **all information about my account** when I click on the **Account** entry in the app's menu (drawer), so that I know which account is active and whether I am currently authenticated.

## Feature Branch

`feature/account-information`

## Goals

- Make the **Account** menu entry in the drawer clickable and open an account information view.
- Display **all available account information** (account email, Keycloak enabled flag, authentication status).
- Provide login/logout affordances where relevant.
- Keep the implementation consistent with the existing architecture (API layer, features, MUI, routing).

## Current State / Context

- The Account entry in `src/components/AppShell.tsx` (`DrawerList`) is currently a **disabled** `ListItemButton`:
  - `key="Account"`, `disabled`, `selected={selectedItem('#/account')}`
  - Icon: `AccountCircle`, label: `Account`
- There is **no `/account` route** yet (`src/common/components/App.tsx` → `AuthenticatedRoutes`); an unknown path currently falls through to `NotFoundPage`.
- Frontend auth layer:
  - `src/api/auth.ts` → `AuthStatus { keycloakEnabled: boolean; authenticated: boolean }`, `getAuthStatus()`, `getKeycloakLoginUrl()`, `redirectToLogin()`
  - Backend contract: `GET /api/v1/auth/status` → `{ keycloakEnabled, authenticated }` (verified vs Go backend `AuthStatusResponse`)
- Backend currently exposes **status flags only**; the account email is derived server-side from the Keycloak ID token but is not yet part of a customer-facing response.
- Login flow: `redirectToLogin(returnTo)` → backend `/api/v1/auth/keycloak/login` → Keycloak callback → backend sets HttpOnly cookies; status re-checked via `getAuthStatus()`.

## Feature Description (User Story)

> When I click on the **Account** menu entry, the application shows me the information of the account I am using (e.g. email address and authentication status), so I can verify my account context and log in / out if needed.

## Implementation Plan

### 1. Backend (contract decision / optional)

- [ ] Decide how account email / full account info is surfaced to the SPA:
  - Option A: extend `GET /api/v1/auth/status` response (`AuthStatusResponse`) with e.g. `email` (only when authenticated).
  - Option B: add new endpoint (e.g. `GET /api/v1/account`) returning account details.
- [ ] If an email is only available after Keycloak verification, ensure status endpoint can return it.

### 2. Frontend

- [ ] **Enable Account menu entry** in `AppShell.tsx`:
  - Remove `disabled` from the Account `ListItemButton`.
  - Wrap in `NavLink to="/account"` (like other entries) or add onClick navigation.
- [ ] **Add `/account` route** in `src/common/components/App.tsx` → authenticated routes → new Account view.
- [ ] **Create Account view** (new feature component, e.g. `src/features/account/Account.tsx`, or page under `src/pages/`):
  - Fetch account/auth info via `src/api/auth.ts`.
  - Display:
    - Account email (if available)
    - `keycloakEnabled` status
    - `authenticated` status
    - Login / logout actions (logout via backend auth endpoints).
- [ ] **Extend API layer** (`src/api/auth.ts`, `src/api/types.ts`):
  - Add account info type / fetch function (e.g. `getAccountInfo()` or extend `AuthStatus` with `email`).
- [ ] **Styling**: MUI components consistent with existing views (Card, Typography, Button); responsive.

### 3. Testing

- [ ] Add/extend Jest tests for the new Account view and API functions.
- [ ] Run frontend QA: `npm run lint` → `npm test` → `npm run build`.

## File Changes Expected

```
docs/
  feature-plan-account-information.md (new)

src/
  api/
    auth.ts        (modified — account info fetching / types)
    types.ts       (modified — account types)
  components/
    AppShell.tsx  (modified — enable Account menu entry + navigate)
  common/
    components/
      App.tsx     (modified — add /account route)
  features/
    account/      (new — Account view component)   # or src/pages/
  pages/          (if applicable)
test/             (new/extended tests)
```

## Design / UX Notes

- Clicking **Account** in the drawer should open the account information view (no separate auth guard changes expected beyond existing routing).
- Information display should be read-only initially; account editing (if any) can be a later feature.
- Keep backend as source of truth; SPA only displays what backend provides.

## Acceptance Criteria

- [ ] Account menu entry is clickable and opens the account information view.
- [ ] The view shows all available account information (email, auth status).
- [ ] Unauthenticated state is handled gracefully (login prompt / status).
- [ ] Existing frontend tests, lint and build still pass.

## Security Considerations

- [ ] **Account scoping / IDOR:** Any new account information endpoint (or extended `/auth/status`) must resolve the account **from the verified Keycloak token** server-side and never from client-supplied data.
- [ ] **User enumeration:** Avoid new unauthenticated endpoints that reveal account details; the existing public auth status should remain the only broadly visible status signal.
- [ ] **Logout hardening:** Logout should clear **both** the access token and refresh token cookies (currently only the access token cookie is deleted via `DeleteTokenCookie`), and ideally also call the Keycloak end-session endpoint to invalidate the SSO session.
- [ ] **Cookie/token hygiene:** Keep `Secure`, `HttpOnly`, `SameSite=Lax` flags and token lifetimes (access 1h, refresh 30d) from the net/http refactor; SPA must never read/write tokens itself.
- [ ] **Rate limiting:** Auth-related endpoints should remain covered by the global rate limiter (100 req/min per IP).

## Notes / Open Questions

- Backend response shape for account email (`AuthStatusResponse` extension vs new endpoint) needs backend decision.
- Logout implementation details (backend endpoint behavior) to be confirmed.

## Resources

- Frontend AGENTS.md: `/home/chii/workspace/recipes-manager-comb/recipes-manager-ui/AGENTS.md`
- Existing plan example: `docs/feature-plan-rm-logo.md`
