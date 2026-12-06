# UI Design Documents

This folder contains design documents for the Recipes Manager UI, including UI adaptations for backend changes and new feature implementations.

## Background

The Recipes Manager application has undergone significant architectural changes:

1. **Recipe Ownership**: Every recipe now belongs to an authenticated account
2. **Account-Specific Sources**: External recipe sources (like Google Drive) now belong to individual accounts, not the entire system
3. **Access Control**: Restricted access to authenticated users only, with public/private recipe visibility

These changes require corresponding UI adaptations to:
- Handle authentication requirements for all operations
- Display ownership and visibility information
- Manage per-account source connections
- Provide appropriate user feedback and error handling

## Quick Start

**Start here:** [QUICK_START.md](./QUICK_START.md)

This comprehensive overview document covers:
- ✅ Project overview and technology stack
- ✅ All core requirements (R1-R5)
- ✅ Detailed feature descriptions
- ✅ Architectural concepts and patterns
- ✅ Complete implementation plans with timelines
- ✅ Documentation structure and navigation

## Design Documents

### Overview & Master Documents

#### 1. [QUICK_START.md](./QUICK_START.md) ⭐ **START HERE**
Comprehensive overview of all requirements, features, concepts, and implementation plans. This is the master document that ties everything together.

#### 2. [FEATURE_ACCESS_CONTROL.md](./FEATURE_ACCESS_CONTROL.md) ⭐ **NEW**
Detailed design for the access control system:
- Authentication-required access (Phase 1)
- Recipe visibility (Public/Private) (Phase 2)
- Ownership validation
- Backend and frontend implementation plans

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

#### 6. [FEATURE_USER_MENU.md](./FEATURE_USER_MENU.md)
Plan for replacing the header's Sign in/out button and account icon with a
single user menu:
- User icon opens a popup menu on click
- Entries: Logout (Sign in when signed out) and My Account (opens `/account`)
- Removal of the dedicated logout button from the header
- Reuses the existing `AuthMenuItem` component; no backend changes

## Implementation Status

### ✅ Recently Completed (Access Control Feature)

The following features have been **fully implemented** and are documented in [FEATURE_ACCESS_CONTROL.md](./FEATURE_ACCESS_CONTROL.md):

1. **R1: Authentication-Required Access** (Phase 1)
   - All routes except `/login`, `/signup`, `/oauth-callback`, `/401`, `/health` require authentication
   - ProtectedRoute and PublicRoute components updated
   - App.tsx routing structure modified
   - SignUpPage created to match LoginPage pattern
   - ✅ **Status: Complete and tested**

2. **R3: Recipe Visibility** (Phase 2)
   - Backend: Visibility enum, field added to Recipe model
   - Backend: Database queries filter by visibility
   - Backend: Ownership validation on all mutations
   - Frontend: Visibility field added to Recipe type
   - Frontend: Visibility toggle in RecipeForm
   - ✅ **Status: Complete and tested**

### 📋 Implementation Priority

#### Backend Adaptation Priority
1. **High Priority**: Authentication integration and protected routes
2. **High Priority**: API client updates for new endpoints
3. **Medium Priority**: Recipe ownership UI (owner display, edit/delete restrictions)
4. **Medium Priority**: Account sources management UI
5. **Low Priority**: Enhanced features (recipe sharing, source statistics)

#### Frontend Feature Priority
1. **High Priority**: Dark mode implementation (user experience enhancement)
2. **Medium Priority**: Theme persistence and system preference detection
3. **Medium Priority**: Component color updates for theme consistency

## Related Backend Documentation

- [Backend Architecture](../../recipes-manager/design/ARCHITECTURE.md)
- [Recipe Ownership Feature](../../recipes-manager/design/FEATURE_RECIPE_OWNERSHIP.md)
- [Account Sources Feature](../../recipes-manager/design/FEATURE_ACCOUNT_SOURCES.md)
