# Feature: User Menu in Header (UserMenu)

## Overview

Replace the two separate header controls on the right side — the `AuthButton`
(Sign in/Sign out) and the `AccountCircle` icon (direct navigation to
`/account`) — with a single **user menu**: clicking the user icon opens a
popup menu with account-related actions.

The menu starts with two entries:

1. **Logout** (or **Sign in** when signed out — see Auth State Handling)
2. **My Account** — opens the detailed account view (`/account`)

The dedicated logout button in the header is removed as part of this feature.

This reduces header clutter, groups all account actions in one predictable
place, and follows the common "avatar/account menu" pattern used by most web
applications.

## Current State

`src/components/AppShell.tsx` renders, right-aligned in the toolbar:

```tsx
<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
    <ThemeToggle />
    <AuthButton color='inherit' />          {/* Sign in / Sign out button */}
    <Tooltip title={...}>
        <IconButton component={NavLink} to="/account" aria-label="Account" ...>
            <AccountCircle />               {/* navigates directly to /account */}
        </IconButton>
    </Tooltip>
</Box>
```

Facts relevant to this feature:

- `AuthButton` (`src/components/AuthButton.tsx`) is used **only** in the
  header; it adapts between "Sign in" (`redirectToLogin()`) and "Sign out"
  (`logout()`) based on `useAuth()`.
- `AuthMenuItem` (`src/components/AuthMenuItem.tsx`) already exists as an
  auth-adaptive menu item with the same behavior, but is currently **unused**
  in `src/` (only covered by `test/authComponents.test.tsx`). This feature
  revives it.
- The detailed account view is the `Account` component at route `/account`
  (protected route, `src/common/components/App.tsx`).
- `useAuth().logout(returnTo?)` clears local state, calls
  `GET /api/v1/auth/keycloak/logout`, then redirects to `/login`.
- Signed-in state is computed as `!loading && isAuthenticated()` —
  authentication is always required; there is no dev-mode bypass.

## Dependencies

None — no backend changes and no new API endpoints. The feature only
rearranges existing UI and reuses existing auth plumbing
(`useAuth`, `redirectToLogin`).

## User Experience

### User Flow

1. **Open the menu**
   - User clicks (or activates via keyboard) the `AccountCircle` icon in the
     header.
   - A menu opens anchored below the icon.
   - Clicking outside the menu, pressing `Escape`, or selecting an entry
     closes it (default MUI `Menu` behavior).

2. **Open the account view**
   - User selects **My Account**.
   - Menu closes; the app navigates to `/account` (the detailed account
     view) — same destination as clicking the icon today.

3. **Logout**
   - User selects **Logout**.
   - Menu closes; `logout()` runs: backend logout endpoint is called and the
     browser redirects to `/login` (existing behavior, unchanged).

### Menu Entries

| # | Entry (signed in) | Entry (signed out) | Action | Icon |
|---|-------------------|--------------------|--------|------|
| 1 | My Account | *(hidden)* | navigate to `/account` | `ManageAccounts` |
| 2 | Logout | Sign in | `logout()` / `redirectToLogin()` | `Logout` / `Login` |

"My Account" is a plain `MenuItem`, only rendered when signed in —
`/account` is a protected route, so offering it to signed-out users would
just bounce them to the login page. The Logout/Sign in entry is rendered
via the existing `AuthMenuItem`, which adapts its label and action to the
auth state (this is why "Sign in" replaces "Logout" when signed out).

### Visual Design

- **Trigger:** the existing `AccountCircle` `IconButton` keeps its current
  styling (circular, green border when signed in, muted border when signed
  out) and its tooltip (`Account — signed in` / `Account — signed out`).
  It changes from a `NavLink` to a plain `IconButton` that toggles the menu.
- **Menu:** standard MUI `Menu` (`anchorOrigin: bottom/right`), anchored to
  the icon. Entries use `ListItemIcon` + `ListItemText` for consistency with
  the drawer navigation.
- **Removed:** the `AuthButton` ("Sign in"/"Sign out" text button) no longer
  appears in the header. The header right side becomes:
  `ThemeToggle` + `UserMenu`.

### Auth State Handling

| State | Trigger tooltip | Menu content |
|-------|-----------------|--------------|
| Loading | `Account — signed out` | `Sign in` only (never pretend to be signed in while loading) |
| Signed out | `Account — signed out` | `Sign in` only |
| Signed in | `Account — signed in` | `Logout`, `My Account` |

This preserves everything the removed `AuthButton` offered: signed-out users
still get a one-click path to the login flow from the header.

## Implementation

### 1. New component: `UserMenu`

**File:** `src/components/UserMenu.tsx` (new; one component per file, placed
next to `ThemeToggle.tsx` since both live in the header)

```tsx
import AccountCircle from '@mui/icons-material/AccountCircle';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthMenuItem } from './AuthMenuItem';

export function UserMenu() {
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const navigate = useNavigate();
    const { isAuthenticated, loading } = useAuth();
    const signedIn = !loading && isAuthenticated();

    const handleOpen = useCallback((event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    }, []);

    const handleClose = useCallback(() => {
        setAnchorEl(null);
    }, []);

    const handleAccount = useCallback(() => {
        handleClose();
        navigate('/account');
    }, [handleClose, navigate]);

    return (
        <>
            <Tooltip title={signedIn ? 'Account — signed in' : 'Account — signed out'}>
                <IconButton
                    onClick={handleOpen}
                    aria-label="Account menu"
                    aria-haspopup="menu"
                    aria-expanded={anchorEl !== null}
                    sx={{
                        color: signedIn ? 'success.light' : (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.85)',
                        border: '1px solid',
                        borderColor: signedIn ? 'success.light' : (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)',
                        borderRadius: '50%',
                    }}
                >
                    <AccountCircle />
                </IconButton>
            </Tooltip>
            <Menu
                anchorEl={anchorEl}
                open={anchorEl !== null}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
                {signedIn && (
                    <MenuItem onClick={handleAccount}>
                        <ListItemIcon><ManageAccountsIcon /></ListItemIcon>
                        <ListItemText primary="My Account" />
                    </MenuItem>
                )}
                {/* Signed out → "Sign in", signed in → "Logout" */}
                <AuthMenuItem authenticatedContent="Logout" unauthenticatedContent="Sign in" />
            </Menu>
        </>
    );
}

export default UserMenu;
```

Notes:

- The signed-in computation mirrors the header logic exactly; authentication
  is always required (the former dev-mode bypass was removed).
- `AuthMenuItem` handles the `logout()` / `redirectToLogin()` dispatch and
  the menu item's own `onClick` closes the menu via the `Menu`'s `onClose`
  (selection does not need an explicit close call).

### 2. `AppShell.tsx` changes

**File:** `src/components/AppShell.tsx` (modified)

In `AppHeader`:

```diff
-                        <ThemeToggle />
-                        <AuthButton color='inherit' />
-                        <Tooltip title={signedIn ? 'Account — signed in' : 'Account — signed out'}>
-                            <IconButton
-                                component={NavLink}
-                                to="/account"
-                                aria-label="Account"
-                                sx={{ ... }}
-                            >
-                                <AccountCircle />
-                            </IconButton>
-                        </Tooltip>
+                        <ThemeToggle />
+                        <UserMenu />
```

- Remove imports that become unused: `AuthButton`, `AccountCircle`, `Tooltip`
  (check `noUnusedLocals` — `tsc` is strict). `NavLink` stays (used by
  `DrawerList`).
- The local `signedIn` variable in `AppHeader` becomes unused → remove it
  (it moves into `UserMenu`).

### 3. Remove the dead `AuthButton`

`AuthButton` is used only in the header, so after this change it is dead
code:

- Delete `src/components/AuthButton.tsx`.
- Update `test/authComponents.test.tsx`: remove the `AuthButton` import and
  its `describe('AuthButton', ...)` block (other suites in the file —
  `ProtectedRoute`, `AuthMenuItem`, `AuthStatusIndicator`, error components —
  stay).
- `AuthMenuItem` stays and gains a real consumer (`UserMenu`).

### 4. API layer

No changes. No new endpoints; logout keeps using the existing backend
endpoint via `AuthContext`. The API-contract table in `AGENTS.md` is
unaffected.

## Accessibility

- Trigger keeps an `aria-label` (now "Account menu") and gains
  `aria-haspopup="menu"` + `aria-expanded`.
- MUI `Menu` provides focus trap, `Escape`-to-close, arrow-key navigation
  between entries, and focus restoration to the trigger on close.
- Entries are real menu items (keyboard reachable, visible focus).
- Tooltip text still communicates signed-in state for screen-reader/mouse
  users.

## Testing Plan

### New tests

**File:** `test/UserMenu.test.tsx` (new; `@testing-library/react` +
`MemoryRouter`, mocking `global.fetch` per repo conventions)

Cases:

1. Renders the account trigger button (accessible name "Account menu").
2. Clicking the trigger opens the menu; pressing `Escape` closes it.
3. **Signed in** (mocked auth status `{ keycloakEnabled: true,
   authenticated: true }`): menu shows **Logout** and **My Account**.
4. **Signed out** (`authenticated: false`): menu shows **Sign in** and
   hides **My Account**.
5. **My Account** navigates to `/account` (render inside `Routes` and assert
   the account route rendered).
6. **Logout** calls the backend logout endpoint (mocked `fetch`). The
   redirect itself is *not* asserted: jsdom ≥ 21 makes `window.location`
   non-configurable and does not implement navigation, so the usual
   stub pattern is unavailable (asserting the endpoint call covers the
   component's contract; the redirect lives in `AuthContext.logout`).

### Updated tests

- `test/authComponents.test.tsx`: drop the `AuthButton` describe block when
  the component is deleted.

### Acceptance criteria

- [ ] Header right side shows only `ThemeToggle` + user icon; no Sign in/out
      button.
- [ ] Clicking the user icon opens a menu with the entries above; no direct
      navigation to `/account` on plain click anymore.
- [ ] "My Account" opens the detailed account view (`/account`).
- [ ] "Logout" logs out via the existing flow and lands on `/login`.
- [ ] Signed-out users see "Sign in" in the menu and can reach the login
      flow from the header.
- [ ] `npm run lint` → `npm run audit` → `npm run test:coverage` →
      `npm run build` all pass.

## Rollback Plan

UI-only change, no API or data migration:

1. Revert the feature commit(s) (`git revert`), or
2. Re-add `<AuthButton color='inherit' />` and the `NavLink` icon in
   `AppHeader` and hide `<UserMenu />`.

No database or backend state is affected by rollback.

## Future Enhancements

1. **More entries:** the menu is the natural home for future account-related
   actions (e.g., dark-mode shortcut, "My Recipe Sources", account deletion
   from `FEATURE_ACCOUNT_DELETION.md`).
2. **Identity header:** show the user's email/name above the entries (needs
   a profile field from the backend or the OIDC ID token via the backend).
3. **Signed-in indicator:** small green dot on the avatar instead of (or in
   addition to) the border color.
4. **Keyboard shortcut** to open the menu.

## References

- MUI Menu: https://mui.com/material-ui/react-menu/
- MUI MenuList: https://mui.com/material-ui/react-menu-list/
- Related design: `FEATURE_ACCOUNT_DELETION.md` (account view actions),
  `AUTHENTICATION_INTEGRATION.md` (login/logout flows)
- Existing components reused: `src/components/AuthMenuItem.tsx`,
  `src/context/AuthContext.tsx` (`logout`), `src/api/auth.ts`
  (`redirectToLogin`)

## Version History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-12-06 | Vibe | Initial design |
| 1.1 | 2026-12-06 | Vibe | Implemented; test plan adjusted (jsdom ≥ 21 blocks `window.location` stubbing — logout test asserts the endpoint call instead) |
| 1.2 | 2026-12-06 | Vibe | Menu entry order: "My Account" first, "Logout"/"Sign in" second |
| 1.3 | 2026-12-06 | Vibe | Removed dev-mode (Keycloak-disabled) support: signed-in state is now purely `!loading && isAuthenticated()` |