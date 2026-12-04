# UI Design Documents

This folder contains design documents for UI adaptations required by backend changes to the Recipes Manager application.

## Background

The backend has undergone significant architectural changes:

1. **Recipe Ownership**: Every recipe now belongs to an authenticated account
2. **Account-Specific Sources**: External recipe sources (like Google Drive) now belong to individual accounts, not the entire system

These changes require corresponding UI adaptations to:
- Handle authentication requirements for recipe mutations
- Display ownership information
- Manage per-account source connections
- Provide appropriate user feedback and error handling

## Design Documents

### Backend Adaptation Documents

#### 1. [ADAPTATION_RECIPE_OWNERSHIP.md](./ADAPTATION_RECIPE_OWNERSHIP.md)
Plans UI changes required for recipe ownership feature:
- Authentication flow integration
- Recipe creation/editing/deletion with ownership
- Ownership display in UI
- Error handling for unauthorized operations

#### 2. [ADAPTATION_ACCOUNT_SOURCES.md](./ADAPTATION_ACCOUNT_SOURCES.md)
Plans UI changes required for account-specific sources:
- New account sources management page
- OAuth flow for per-account connections
- Source list and status display
- Sync operations for account sources
- Migration from global sources

#### 3. [AUTHENTICATION_INTEGRATION.md](./AUTHENTICATION_INTEGRATION.md)
Plans authentication state management across the application:
- Auth context implementation
- Protected routes
- Login/logout flows
- Session management

#### 4. [API_ADAPTATION_PLAN.md](./API_ADAPTATION_PLAN.md)
Details changes needed to API client code:
- New endpoints for account sources
- Updated request/response types
- Error handling for 401/403 responses
- Authentication headers and cookies

### Frontend Feature Documents

#### 5. [FEATURE_DARK_MODE.md](./FEATURE_DARK_MODE.md)
Comprehensive plan for implementing dark mode in the UI:
- User-selectable theme toggle (light/dark/system)
- Persistent theme preference storage
- OS-level color scheme detection
- Complete color palette for both themes
- Component-specific adaptation requirements
- Implementation architecture and code examples
- Testing plan and acceptance criteria
- Migration strategy and rollback plan

## Implementation Priority

### Backend Adaptation Priority
1. **High Priority**: Authentication integration and protected routes
2. **High Priority**: API client updates for new endpoints
3. **Medium Priority**: Recipe ownership UI (owner display, edit/delete restrictions)
4. **Medium Priority**: Account sources management UI
5. **Low Priority**: Enhanced features (recipe sharing, source statistics)

### Frontend Feature Priority
1. **High Priority**: Dark mode implementation (user experience enhancement)
2. **Medium Priority**: Theme persistence and system preference detection
3. **Medium Priority**: Component color updates for theme consistency

## Related Backend Documentation

- [Backend Architecture](../../recipes-manager/design/ARCHITECTURE.md)
- [Recipe Ownership Feature](../../recipes-manager/design/FEATURE_RECIPE_OWNERSHIP.md)
- [Account Sources Feature](../../recipes-manager/design/FEATURE_ACCOUNT_SOURCES.md)
