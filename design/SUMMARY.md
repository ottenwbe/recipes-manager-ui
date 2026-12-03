# Design Documents Summary: UI Adaptations for Backend Changes

## Overview

This folder contains comprehensive design documents for adapting the Recipes Manager UI to support the backend's major architectural changes:

1. **Recipe Ownership**: Every recipe now belongs to an authenticated account
2. **Account-Specific Sources**: External sources (Google Drive, Dropbox, etc.) now belong to individual accounts

These changes were implemented in the backend as documented in:
- [`FEATURE_RECIPE_OWNERSHIP.md`](../../recipes-manager/design/FEATURE_RECIPE_OWNERSHIP.md)
- [`FEATURE_ACCOUNT_SOURCES.md`](../../recipes-manager/design/FEATURE_ACCOUNT_SOURCES.md)
- [`ARCHITECTURE.md`](../../recipes-manager/design/ARCHITECTURE.md)

---

## Design Documents Created

### 📋 1. [README.md](./README.md)
**Purpose**: Overview and navigation for the design documents

**Contents**:
- Background on backend changes
- List of all design documents
- Implementation priority
- Related backend documentation references

**Key Information**:
- Links to all design documents
- Implementation priority order
- References to backend design documents

---

### 📋 2. [ADAPTATION_RECIPE_OWNERSHIP.md](./ADAPTATION_RECIPE_OWNERSHIP.md)
**Purpose**: Detailed plan for adapting the UI to recipe ownership

**Backend Changes Covered**:
- Recipe model now has `Owner` field (UUID)
- Create/Update/Delete require authentication
- Only owner can modify their recipes
- Public read access remains
- New endpoint: `/api/v1/recipes/me`

**UI Changes Required**:

#### Authentication State Management
- **AuthContext**: Global authentication state
- **useAuth hook**: Access auth state from components
- **AuthProvider**: Wraps the app with auth state

#### Protected Routes
- **ProtectedRoute component**: Wraps routes requiring auth
- **PublicRoute component**: Ensures public routes redirect if logged in
- **Login page**: Entry point for authentication

#### API Client Updates
- Add `credentials: 'include'` to mutation requests
- Enhanced error handling for 401/403
- New functions: `getMyRecipes()`, `isRecipeOwner()`

#### Component Updates
- **RecipeCard**: Show owner, conditionally display edit/delete
- **RecipeForm**: Check authentication before submission
- **RecipeDialog**: Verify edit permissions
- **Recipes list**: Add "My Recipes" view toggle
- **Account page**: Show recipe count and ownership info

#### Helper Components
- **ErrorNotification**: Global error notification system
- **AuthButton**: Button that adapts to auth state
- **AuthMenuItem**: Menu item that adapts to auth state

**Files Affected**: 14 files (2 new, 12 modified)

**Acceptance Criteria**:
- Users cannot create/edit/delete without authentication (Keycloak enabled)
- Users can only edit/delete their own recipes
- Public read access works
- Dev mode works (Keycloak disabled)
- Error messages are clear

---

### 📋 3. [ADAPTATION_ACCOUNT_SOURCES.md](./ADAPTATION_ACCOUNT_SOURCES.md)
**Purpose**: Detailed plan for adapting the UI to account-specific sources

**Backend Changes Covered**:
- Global sources removed (`/api/v1/sources` endpoints gone)
- New account-specific endpoints: `/api/v1/accounts/me/sources/*`
- Each user can connect their own sources
- OAuth flow now per-account
- Tokens stored encrypted per-account

**UI Changes Required**:

#### Type System Updates
- **AccountSource**: New type for account-specific sources
- **SourceType**: Enum for source types (google-drive, dropbox, local)
- **SourceSyncStatus**: Enum for sync states
- **SourceConfig**: Configuration for each source type

#### API Client Updates
- Complete rewrite of `sources.ts`
- New functions for all account source operations:
  - `getAccountSources()`: List user's sources
  - `createAccountSource()`: Connect new source
  - `connectAccountSource()`: Initiate OAuth
  - `syncAccountSource()`: Trigger sync
  - `importFromAccountSource()`: Import recipes
  - `exportToAccountSource()`: Export recipes (where supported)
  - And more...

#### New UI Components
- **AccountSources page**: Main page for managing sources
- **SourceCard**: Displays a single source with actions
- **ConnectSourceDialog**: Modal for connecting new sources
- **OAuthCallback page**: Handles OAuth redirect

#### Navigation Updates
- Update `/src` route to use AccountSources
- Update drawer navigation
- Remove old Sources/Source components

#### OAuth Flow
- Full OAuth flow implementation
- State management for OAuth
- Redirect handling
- Error handling

**Files Affected**: 12 files (6 new, 4 modified, 2 deleted)

**Acceptance Criteria**:
- Users can view their connected sources
- Users can connect new sources via OAuth
- Users can disconnect sources
- Users can trigger sync
- OAuth flow works correctly
- Error messages are clear

---

### 📋 4. [AUTHENTICATION_INTEGRATION.md](./AUTHENTICATION_INTEGRATION.md)
**Purpose**: Comprehensive authentication architecture and integration plan

**Backend Authentication Model**:
- Keycloak OpenID Connect
- JWT tokens as HttpOnly cookies
- Account context from token
- Public read access for GET requests
- Protected mutations (POST/PUT/DELETE)

**UI Authentication Architecture**:

#### Core Components
- **AuthContext**: Manages auth state globally
- **useAuth hook**: Access auth state anywhere
- **AuthProvider**: Context provider
- **useRequireAuth hook**: Simplified auth check

#### Route Protection
- **ProtectedRoute**: Redirects to login if not authenticated
- **PublicRoute**: Redirects to home if already authenticated
- **LoginPage**: Login entry point with redirect handling

#### API Integration
- **authenticatedFetch**: Fetch wrapper with credentials
- **Enhanced error handling**: Consistent 401/403 messages
- **API function updates**: All mutations include credentials

#### Auth-Aware Components
- **AuthButton**: Adapts based on auth state
- **AuthMenuItem**: Menu item that adapts to auth state
- **AuthStatusIndicator**: Visual indicator of auth status
- **ApiErrorBoundary**: Catches and displays API errors

#### Session Management
- **Periodic refresh**: Auto-refresh auth status
- **Logout handling**: Clear state and redirect
- **Session timeout**: Handle expired sessions gracefully

**Files Affected**: 13 files (8 new, 5 modified)

**Acceptance Criteria**:
- Auth state available globally
- Protected routes redirect correctly
- Public routes accessible without auth
- API errors handled consistently
- Session management works
- Dev mode works correctly

---

### 📋 5. [API_ADAPTATION_PLAN.md](./API_ADAPTATION_PLAN.md)
**Purpose**: Detailed plan for updating all API client code

**Backend API Changes**:
- Recipe endpoints: Added owner field, auth required for mutations
- Source endpoints: Removed global, added account-specific
- New endpoints: `/api/v1/recipes/me`, `/api/v1/accounts/me/sources/*`

**UI API Changes Required**:

#### Type System Updates
```typescript
// NEW types added to src/api/types.ts
- AccID: string (UUID type)
- SourceType: 'google-drive' | 'dropbox' | 'local'
- SourceSyncStatus: 'unknown' | 'synced' | 'syncing' | 'error'
- AccountSource: Full account source model
- AccountSourceListResponse: { sources: AccountSource[] }
- AccountSourceCreateRequest: { sourceId, type, name }
- And more...
```

#### Recipe API Updates (`src/api/recipes.ts`)
- Added `authenticatedFetch` wrapper
- Updated all mutation functions to include credentials
- Added new functions:
  - `getMyRecipes()`: Get user's recipes
  - `getRecipesByOwner(ownerId)`: Get recipes by owner
  - `isRecipeOwner(recipeId, userId)`: Check ownership
- Enhanced error handling for 401/403

#### Sources API Rewrite (`src/api/sources.ts`)
- Complete rewrite for account-specific sources
- Added all new functions:
  - `getAccountSources()`: List user's sources
  - `getAccountSource(id)`: Get specific source
  - `createAccountSource()`: Create new source
  - `connectAccountSource()`: Initiate OAuth
  - `updateAccountSource()`: Update source
  - `deleteAccountSource()`: Disconnect source
  - `syncAccountSource()`: Trigger sync
  - `getSyncStatus()`: Get sync status
  - `importFromAccountSource()`: Import recipes
  - `exportToAccountSource()`: Export recipes
- Added source configurations
- Added helper functions

#### API Index Updates (`src/api/index.ts`)
- Organized exports
- Named exports for better organization
- Re-exported all types and functions

#### Common Types Updates (`src/common/types.ts`)
- Updated Recipe type to include owner
- Added AccountSourceUi type for UI
- Added UserSession type
- Updated all imports

**Files Affected**: 5 files (all modified)

**Migration Guide**:
- How to update existing code using Recipe types
- How to update existing code using Sources
- How to update existing code using Recipes API

**Acceptance Criteria**:
- All types updated correctly
- All API functions include proper credentials
- All API functions handle errors consistently
- Type safety maintained
- All imports work correctly

---

### 📋 6. [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md)
**Purpose**: Comprehensive implementation plan with timeline and priorities

**Implementation Plan Overview**:

#### Phase 1: Authentication Foundation (Week 1, Days 1-5)
- Create AuthContext and Provider
- Create ProtectedRoute/PublicRoute
- Update API functions with credentials
- Create LoginPage
- Wrap App with AuthProvider

**Files**: 11 files (2 new, 9 modified)
**Duration**: 2-3 days
**Acceptance**: Auth state management working, protected routes working

#### Phase 2: Type System Updates (Week 1, Days 6-7)
- Update all type definitions
- Fix type errors
- Ensure type safety

**Files**: 2 files (modified)
**Duration**: 1-2 days
**Acceptance**: All types updated, type safety maintained

#### Phase 3: API Client Updates (Week 2, Days 8-10)
- Rewrite sources.ts
- Update recipes.ts
- Update API index
- Test API functions

**Files**: 3 files (2 modified, 1 rewritten)
**Duration**: 2-3 days
**Acceptance**: All API functions working, type safety maintained

#### Phase 4: Account Sources UI (Week 2, Days 11-13)
- Create AccountSources page
- Create helper components
- Update navigation
- Test OAuth flow

**Files**: 8 files (4 new, 2 modified, 2 deleted)
**Duration**: 2-3 days
**Acceptance**: Source management working, OAuth flow working

#### Phase 5: Recipe Ownership UI (Week 2-3, Days 14-16)
- Update RecipeCard and related components
- Add "My Recipes" view
- Update Account page
- Test ownership flows

**Files**: 8 files (modified)
**Duration**: 2-3 days
**Acceptance**: Ownership visible, edit/delete restricted correctly

#### Phase 6: Auth-Aware Components (Week 3, Days 17-18)
- Create AuthButton, AuthMenuItem
- Create AuthStatusIndicator
- Create ApiErrorBoundary
- Create ErrorNotification system

**Files**: 5 files (4 new, 1 modified)
**Duration**: 1-2 days
**Acceptance**: Auth-aware components working, error handling consistent

#### Phase 7: Recipe Form Enhancements (Week 3, Day 19)
- Add export option to RecipeForm
- Add source selection
- Update RecipeUpdateDialog

**Files**: 3 files (modified)
**Duration**: 1 day
**Acceptance**: Export option working

#### Phase 8: Polish & Testing (Week 3-4, Days 20-21+)
- Comprehensive testing
- Fix bugs
- Polish UI/UX
- Performance optimization

**Duration**: 2-3 days
**Acceptance**: All features working, all tests passing, UI polished

**Total Estimated Duration**: 6-8 weeks (3 sprints)
**Total Files Affected**: 38 files (18 new, 18 modified, 2 deleted)
**Total Effort**: 150-200 person-hours

---

## Quick Reference Guide

### Backend Changes Summary

| Feature | Old Behavior | New Behavior |
|---------|-------------|--------------|
| Recipe Owner | No owner | Every recipe has owner (AccID) |
| Create Recipe | No auth required | Auth required, owner set automatically |
| Update Recipe | No auth check | Auth required, owner check |
| Delete Recipe | No auth check | Auth required, owner check |
| Read Recipes | Public | Still public |
| Global Sources | `/api/v1/sources` | Removed |
| Account Sources | N/A | `/api/v1/accounts/me/sources` |
| OAuth Flow | Global | Per-account |

### UI Changes Summary

| Area | Changes |
|------|---------|
| Authentication | Add AuthContext, ProtectedRoute, LoginPage |
| API Client | Add credentials to mutations, handle 401/403 |
| Types | Add owner, AccountSource, SourceType, etc. |
| Recipe UI | **Show owner AccID**, restrict edit/delete, "My Recipes" view |
| Sources UI | New AccountSources page, **show accountId**, OAuth flow, per-account |
| Error Handling | Consistent messages, global notifications |

**Note**: The requirement to display ownership information (AccID) for both recipes and sources has been explicitly added to all relevant design documents.

### Key API Endpoints

#### Recipe Endpoints
- GET `/api/v1/recipes` - List all recipes (public)
- GET `/api/v1/recipes/me` - List my recipes (auth required)
- POST `/api/v1/recipes` - Create recipe (auth required)
- PUT `/api/v1/recipes/{id}` - Update recipe (auth + owner required)
- DELETE `/api/v1/recipes/{id}` - Delete recipe (auth + owner required)

#### Account Source Endpoints
- GET `/api/v1/accounts/me/sources` - List my sources (auth required)
- POST `/api/v1/accounts/me/sources` - Connect new source (auth required)
- POST `/api/v1/accounts/me/sources/{id}/connect` - OAuth flow (auth required)
- POST `/api/v1/accounts/me/sources/{id}/sync` - Trigger sync (auth required)
- DELETE `/api/v1/accounts/me/sources/{id}` - Disconnect source (auth required)

---

## Getting Started

### For Developers

1. **Read the README** in this folder for overview
2. **Read AUTHENTICATION_INTEGRATION** to understand auth architecture
3. **Read API_ADAPTATION_PLAN** to understand API changes
4. **Read ADAPTATION_RECIPE_OWNERSHIP** for recipe-specific changes
5. **Read ADAPTATION_ACCOUNT_SOURCES** for source-specific changes
6. **Follow IMPLEMENTATION_ROADMAP** for step-by-step implementation

### For Managers

1. **Review IMPLEMENTATION_ROADMAP** for timeline and resource planning
2. **Review Risk Assessment** section for potential issues
3. **Review Acceptance Criteria** for each phase
4. **Review File Changes Summary** for impact analysis

### For Testers

1. **Review Acceptance Criteria** in each design document
2. **Review Testing** section in IMPLEMENTATION_ROADMAP
3. **Focus on**: Authentication flows, ownership checks, OAuth flows, error handling

---

## Cross-Reference Guide

### Need to know about authentication?
- Start with: AUTHENTICATION_INTEGRATION.md
- Related: ADAPTATION_RECIPE_OWNERSHIP.md (ProtectedRoute)
- Related: API_ADAPTATION_PLAN.md (authenticatedFetch)

### Need to know about recipe ownership?
- Start with: ADAPTATION_RECIPE_OWNERSHIP.md
- Related: AUTHENTICATION_INTEGRATION.md (AuthContext)
- Related: API_ADAPTATION_PLAN.md (Recipe types)

### Need to know about account sources?
- Start with: ADAPTATION_ACCOUNT_SOURCES.md
- Related: AUTHENTICATION_INTEGRATION.md (auth requirements)
- Related: API_ADAPTATION_PLAN.md (Sources API)

### Need to know about API changes?
- Start with: API_ADAPTATION_PLAN.md
- Related: ADAPTATION_RECIPE_OWNERSHIP.md (API functions)
- Related: ADAPTATION_ACCOUNT_SOURCES.md (API functions)

### Need to know about implementation plan?
- Start with: IMPLEMENTATION_ROADMAP.md
- Contains: All phases, timelines, dependencies, resources

---

## Checklists

### For Code Review

- [ ] Type safety maintained
- [ ] Authentication checks in place
- [ ] Error handling consistent
- [ ] Loading states implemented
- [ ] Accessibility considered
- [ ] Performance acceptable

### For Testing

- [ ] Authentication flows tested
- [ ] Protected routes tested
- [ ] Recipe ownership tested
- [ ] Account sources tested
- [ ] OAuth flow tested
- [ ] Error scenarios tested
- [ ] Dev mode tested

### For Deployment

- [ ] All design documents reviewed
- [ ] All implementation phases complete
- [ ] All acceptance criteria met
- [ ] All tests passing
- [ ] Documentation updated
- [ ] Rollback plan in place

---

## Summary Statistics

### Design Documents
- **Total**: 5 design documents + 1 README
- **Total Words**: ~15,000+ words
- **Total Pages**: ~70+ pages (if printed)

### Implementation Scope
- **Total Files**: 38 files affected
  - 18 new files
  - 18 modified files
  - 2 deleted files
- **Estimated Effort**: 150-200 person-hours
- **Estimated Duration**: 6-8 weeks

### Backend References
- **Backend Design Docs**: 3 documents
- **Total Backend Pages**: ~1,500+ lines of documentation
- **Backend Changes**: Recipe ownership + Account sources

---

## Conclusion

These design documents provide a comprehensive, detailed, and actionable plan for adapting the Recipes Manager UI to support the backend's recipe ownership and account-specific sources features. They cover:

1. **What needs to change** (backend changes summary)
2. **Why it needs to change** (user stories, goals)
3. **How to implement it** (detailed code examples)
4. **When to implement it** (phased roadmap)
5. **How to verify it** (acceptance criteria)

By following these documents, the development team can systematically implement the required changes while maintaining code quality, type safety, and a positive user experience.

**Next Steps**:
1. Review all design documents
2. Prioritize based on business needs
3. Create sprint plan
4. Start implementation with Phase 1
5. Track progress against acceptance criteria
