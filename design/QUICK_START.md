# Recipes Manager - Comprehensive Overview

## Table of Contents

1. [Project Overview](#project-overview)
2. [Core Requirements](#core-requirements)
3. [Feature Descriptions](#feature-descriptions)
4. [Architectural Concepts](#architectural-concepts)
5. [Implementation Plans](#implementation-plans)
6. [Documentation Structure](#documentation-structure)

---

## Project Overview

### What is Recipes Manager?

Recipes Manager is a web application for managing, sharing, and discovering recipes. It provides:
- Recipe creation, editing, and deletion
- Recipe browsing and search
- External source integration (Google Drive, etc.)
- User authentication and authorization
- Access control for recipes

### Technology Stack

**Frontend (recipes-manager-ui):**
- React 18 + TypeScript
- React Router v6
- Material-UI (MUI) v5
- Axios for API calls
- Keycloak OpenID Connect for authentication

**Backend (recipes-manager):**
- Go (Golang)
- MongoDB for data storage
- Keycloak for identity management
- RESTful API design

**Infrastructure:**
- Kubernetes (Minikube for development)
- Helm charts for deployment
- Docker containers

---

## Core Requirements

### R1: Authentication Required

**Description:** Only logged-in users can view recipes.

**Rationale:** 
- Protect user content
- Enable personalized experiences
- Comply with data protection requirements

**Implementation:**
- All recipe read operations require authentication
- Unauthenticated users redirected to login page
- Public routes: `/login`, `/signup`, `/oauth-callback`, `/health`
- All other routes protected

**Status:** ✅ Implemented (Phase 1)

---

### R2: Recipe Ownership

**Description:** Each recipe belongs to an authenticated user account.

**Rationale:**
- Enable user-specific content management
- Support access control
- Track recipe creators

**Rules:**
- Owner can create, read, update, delete their recipes
- Owner field stored as UUID in recipe document
- Non-owners cannot modify recipes

**Implementation:**
- Backend: Owner field in Recipe model
- Frontend: Show owner ID in recipe cards
- API: Ownership validation on all mutations

**Status:** ✅ Implemented

---

### R3: Recipe Visibility (Public/Private)

**Description:** Users can control whether their recipes are public or private.

**Rationale:**
- Allow users to share recipes with community
- Allow users to keep recipes private
- Provide flexibility in content sharing

**Rules:**
- **Public recipes:** Visible to all authenticated users
- **Private recipes:** Visible only to owner
- Default: Public (for backward compatibility)

**Implementation:**
- Backend: `visibility` field in Recipe model (enum: "public", "private")
- Frontend: Visibility toggle in RecipeForm
- API: Filter recipes by visibility in list endpoints

**Status:** ✅ Implemented (Phase 2)

---

### R4: Account-Specific Sources

**Description:** External recipe sources belong to individual user accounts.

**Rationale:**
- Users connect their own cloud storage (Google Drive, etc.)
- OAuth tokens stored per-account
- Each user manages their own sources

**Implementation:**
- Backend: `/api/v1/accounts/me/sources/*` endpoints
- Frontend: AccountSources page
- OAuth: Per-account authorization flow

**Status:** ✅ Implemented

---

### R5: Authentication with Keycloak

**Description:** Keycloak OpenID Connect for user authentication.

**Implementation:**
- Backend: Keycloak integration with JWT tokens
- Frontend: AuthContext for auth state
- Tokens: HttpOnly cookies for security

**Status:** ✅ Implemented

---

## Feature Descriptions

### Feature 1: Authentication System

#### Overview
Central authentication system using Keycloak OpenID Connect with JWT tokens stored as HttpOnly cookies.

#### Components

**Backend:**
- Keycloak realm configuration
- Token validation middleware
- Authentication endpoints:
  - `GET /api/v1/auth/status` - Check auth status
  - `GET /api/v1/auth/keycloak/login` - Initiate login
  - `GET /api/v1/auth/keycloak/register` - Initiate registration
  - `GET /api/v1/auth/keycloak/callback` - OAuth callback
  - `POST /api/v1/auth/logout` - Logout

**Frontend:**
- `AuthContext` - Global authentication state
- `ProtectedRoute` - Route wrapper for authenticated routes
- `PublicRoute` - Route wrapper for public routes
- `LoginPage` - Login UI with Keycloak redirect
- `SignUpPage` - Registration UI with Keycloak redirect
- `AuthButton` - Login/logout button component

#### Flow

```
User → Click Login → Redirect to Keycloak → Authenticate → 
Callback to /oauth-callback → Set cookies → Redirect to original page
```

#### Dev Mode
When Keycloak is disabled (development mode):
- All users treated as authenticated
- No redirect to Keycloak
- Simulates authentication for testing

---

### Feature 2: Recipe Ownership

#### Overview
Every recipe is associated with an owner (user account).

#### Data Model

```typescript
// Backend (Go)
type Recipe struct {
    ID        string    `json:"id" bson:"_id"`
    Title     string    `json:"title" bson:"title"`
    Owner     string    `json:"owner" bson:"owner"`      // UUID of owner
    // ... other fields
}

// Frontend (TypeScript)
interface Recipe {
    id: string;
    title: string;
    owner: string;  // Account UUID
    // ... other fields
}
```

#### API Changes

**Create Recipe:**
- Owner automatically set to authenticated user
- Cannot be overridden by client

**Update/Delete Recipe:**
- Verify owner matches authenticated user
- Return 403 Forbidden if not owner

**List Recipes:**
- No ownership filter by default (shows all accessible recipes)
- Can filter by owner: `GET /api/v1/recipes?owner=<accountId>`

---

### Feature 3: Recipe Visibility

#### Overview
Users can mark recipes as public or private to control visibility.

#### Data Model

```typescript
// Backend (Go)
type Visibility string

const (
    VisibilityPublic  Visibility = "public"
    VisibilityPrivate Visibility = "private"
)

type Recipe struct {
    // ... existing fields
    Visibility Visibility `json:"visibility" bson:"visibility"`
}

// Frontend (TypeScript)
type Visibility = "public" | "private";

interface Recipe {
    // ... existing fields
    visibility: Visibility;
}
```

#### Visibility Rules

| Visibility | Owner Can See | Other Authenticated Users Can See | Unauthenticated Users Can See |
|------------|---------------|------------------------------------|-------------------------------|
| Public     | ✅ Yes        | ✅ Yes                             | ❌ No (require auth)          |
| Private    | ✅ Yes        | ❌ No                              | ❌ No (require auth)          |

#### API Behavior

**GET /api/v1/recipes** (List all accessible recipes):
```
Returns:
- All PUBLIC recipes from all users
- All PRIVATE recipes owned by authenticated user
```

**GET /api/v1/recipes?myRecipes=true** (List my recipes):
```
Returns:
- All recipes owned by authenticated user (regardless of visibility)
```

**POST /api/v1/recipes** (Create recipe):
```
Request body:
{
    "title": "My Recipe",
    "visibility": "private"  // Optional, default: "public"
}
```

**PUT /api/v1/recipes/:id** (Update recipe):
```
- Must be owner
- Can change visibility
```

---

### Feature 4: Access Control

#### Overview
Comprehensive access control system restricting recipe access to authenticated users only, with support for public/private recipe visibility.

#### Access Matrix

| Action | Authenticated User | Unauthenticated User |
|--------|-------------------|---------------------|
| View Public Recipe | ✅ Yes | ❌ No (401/403) |
| View Private Recipe (own) | ✅ Yes | ❌ No |
| View Private Recipe (others) | ❌ No | ❌ No |
| Create Recipe | ✅ Yes | ❌ No |
| Update Recipe (own) | ✅ Yes | ❌ No |
| Update Recipe (others) | ❌ No (403) | ❌ No |
| Delete Recipe (own) | ✅ Yes | ❌ No |
| Delete Recipe (others) | ❌ No (403) | ❌ No |

#### Error Codes

- **401 Unauthorized:** Missing or invalid authentication credentials
- **403 Forbidden:** Valid credentials but insufficient permissions (e.g., not owner)

---

### Feature 5: Account-Specific Sources

#### Overview
Users can connect their own external recipe sources (Google Drive, etc.) instead of using system-wide sources.

#### API Endpoints

**Old (Removed):**
- `GET /api/v1/sources` - List all sources
- `POST /api/v1/sources` - Create source

**New:**
- `GET /api/v1/accounts/me/sources` - List my sources
- `POST /api/v1/accounts/me/sources` - Connect a new source
- `GET /api/v1/accounts/me/sources/:id` - Get source details
- `PUT /api/v1/accounts/me/sources/:id` - Update source
- `DELETE /api/v1/accounts/me/sources/:id` - Remove source
- `POST /api/v1/accounts/me/sources/:id/sync` - Trigger sync
- `GET /api/v1/accounts/me/sources/:id/recipes` - List recipes from source

#### OAuth Flow

```
1. User clicks "Connect Google Drive"
2. Frontend redirects to /api/v1/accounts/me/sources/google/oauth/start
3. Backend initiates OAuth flow with Google
4. User authenticates with Google
5. Google redirects to backend callback
6. Backend stores encrypted tokens
7. Backend redirects to frontend
8. User sees connected source
```

#### Token Storage
- Tokens encrypted at rest
- Stored per-account in database
- HttpOnly cookies for session management

---

## Architectural Concepts

### Authentication Architecture

#### Keycloak Integration

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│   Backend       │────▶│   Keycloak      │
│   (React)       │     │   (Go)          │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                   │                       │
         │                   │                       │
         │◀──────────────────┤                       │
         │   (HttpOnly       │                       │
         │    Cookies)       │                       │
         │                   │                       │
```

**Flow:**
1. Frontend detects unauthenticated user
2. Frontend redirects to `/api/v1/auth/keycloak/login`
3. Backend initiates Keycloak OAuth flow
4. Keycloak authenticates user
5. Keycloak redirects to backend callback
6. Backend validates tokens, sets HttpOnly cookies
7. Backend redirects to frontend
8. Frontend receives cookies, updates auth state

#### Token Management

- **Access Token:** Short-lived (5 minutes)
- **Refresh Token:** Long-lived (30 days)
- **Storage:** HttpOnly, Secure cookies
- **Validation:** Backend validates on every request

### Route Protection Strategy

#### Public Routes
Routes accessible without authentication:
- `/login`
- `/signup`
- `/oauth-callback`
- `/401`
- `/health`

**Rendering:** Outside `<AppShell>` (no header/menu/footer)

#### Protected Routes
All other routes require authentication:
- `/` (home)
- `/recipes`
- `/my-recipes`
- `/add`
- `/rand`
- `/account/*`

**Rendering:** Inside `<AppShell>` (with header/menu/footer)

#### Route Protection Components

```typescript
// ProtectedRoute.tsx
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  
  if (loading) return null;
  if (!isAuthenticated()) {
    return <Navigate to={`/login?returnTo=${location.pathname}`} />;
  }
  return children;
}

// PublicRoute.tsx
function PublicRoute({ children, redirectIfAuthenticated = '/' }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) return null;
  if (isAuthenticated()) {
    return <Navigate to={redirectIfAuthenticated} />;
  }
  return children;
}
```

### Data Filtering Strategy

#### Backend Filtering
All filtering happens at the database level, not application level:

```go
// Get accessible recipes for user
func (r *RecipeRepository) FindAccessible(ownerID string) ([]Recipe, error) {
    return r.collection.Find(ctx, bson.M{
        "$or": []bson.M{
            {"visibility": "public"},
            {"owner": ownerID},
        },
    }).Decode(&recipes)
}
```

**Principle:** Never trust frontend to filter sensitive data. Always enforce at database level.

#### Frontend Filtering
Frontend can cache and filter for UI purposes, but must assume all data from backend is already filtered.

### Error Handling

#### HTTP Status Codes

| Code | Meaning | Frontend Action |
|------|---------|-----------------|
| 401 | Unauthorized (missing/invalid token) | Redirect to login |
| 403 | Forbidden (insufficient permissions) | Redirect to login or show error |
| 404 | Not Found | Show not found page |
| 500 | Internal Server Error | Show error notification |

#### Frontend Error Boundaries

```typescript
// ApiErrorBoundary.tsx
class ApiErrorBoundary extends Component {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error, info) {
    // Log to error tracking service
  }
  
  render() {
    if (this.state.hasError) {
      if (this.state.error.status === 401 || this.state.error.status === 403) {
        return <Navigate to="/login" />;
      }
      return <ErrorPage error={this.state.error} />;
    }
    return this.props.children;
  }
}
```

---

## Implementation Plans

### Phase 1: Authentication-Required Access

**Objective:** Only logged-in users can see recipes.

#### Backend Tasks

1. **Configuration**
   - Add `security.requireAuthenticationForRead` config flag
   - Default: `false` (for backward compatibility)
   - Can be enabled via environment variable

2. **Middleware Updates**
   - Modify `exemptPathPrefixes` in `middleware.go`
   - Remove `/api/v1/recipes` from exempt GET paths
   - Keep `/api/v1/auth` and `/api/v1/health` as exempt

3. **API Handler Updates**
   - All recipe endpoints return 401/403 for unauthenticated access
   - `GET /api/v1/recipes` - Require auth
   - `GET /api/v1/recipes/:id` - Require auth
   - `GET /api/v1/recipes-random` - Require auth
   - `GET /api/v1/recipes-count` - Optional (can remain public)

#### Frontend Tasks

1. **Route Protection**
   - Modify `ProtectedRoute` to protect all routes by default
   - Modify `PublicRoute` to only allow login/oauth-callback/signup
   - Update `App.tsx` routing structure

2. **Error Handling**
   - Handle 401/403 errors globally
   - Redirect to login page with `returnTo` parameter

3. **Login Page**
   - Already implemented with dev mode support
   - Shows both Login and Create Account options

4. **Signup Page**
   - New component matching LoginPage pattern
   - No header/menu/footer (public route)
   - Dev mode bypass support

#### Testing

- [ ] Unauthenticated access to `/api/v1/recipes` returns 401
- [ ] Unauthenticated access to frontend `/recipes` redirects to `/login`
- [ ] Authenticated users can access all recipes
- [ ] Login redirect flow works correctly
- [ ] Session persistence works
- [ ] Dev mode bypass works

#### Duration
- Backend: 1-2 days
- Frontend: 1-2 days
- Testing: 1 day
- **Total: 2-5 days**

---

### Phase 2: Recipe Visibility

**Objective:** Users can mark recipes as public or private.

#### Backend Tasks

1. **Database Schema**
   - Add `visibility` field to Recipe model
   - Type: `Visibility` enum ("public", "private")
   - Default: "public" (for backward compatibility)

2. **API Updates**
   - Add `visibility` field to Recipe creation DTO
   - Add `visibility` field to Recipe update DTO
   - Modify `GET /api/v1/recipes` to filter by visibility
   - Modify `GET /api/v1/recipes/me` to return all user recipes

3. **Ownership Validation**
   - Verify owner on create (set to authenticated user)
   - Verify owner on update/delete
   - Return 403 Forbidden if not owner

4. **Database Queries**
   - Add `ListAccessible(ownerID)` method
   - Filter: `(visibility = public) OR (owner = ownerID)`

#### Frontend Tasks

1. **Type Updates**
   - Add `Visibility` type
   - Add `visibility` field to Recipe interface

2. **UI Components**
   - Add visibility toggle to RecipeForm
   - Show visibility badge in RecipeCard
   - Show visibility in RecipeDialog

3. **API Client**
   - Update `createRecipe()` to include visibility
   - Update `updateRecipe()` to include visibility
   - Update `getAllRecipes()` to handle filtered results

#### Testing

- [ ] Create recipe with public visibility
- [ ] Create recipe with private visibility
- [ ] View public recipe as different user
- [ ] Cannot view private recipe as different user
- [ ] Owner can view their private recipes
- [ ] Update recipe visibility
- [ ] Ownership validation on update/delete

#### Duration
- Backend: 2-3 days
- Frontend: 2-3 days
- Testing: 1 day
- **Total: 5-7 days**

---

### Phase 3: Recipe Ownership UI

**Objective:** Display and manage recipe ownership in the UI.

#### Tasks

1. **RecipeCard Updates**
   - Show owner ID (raw UUID acceptable)
   - Show edit/delete buttons only if owner
   - Disable edit/delete for non-owners

2. **RecipeDialog Updates**
   - Show owner information
   - Disable edit for non-owners

3. **My Recipes View**
   - Create `MyRecipesPage` component
   - List only recipes owned by user
   - Use `GET /api/v1/recipes/me` endpoint

4. **RecipeForm Updates**
   - Auto-populate owner from auth context
   - Only show form if authenticated

#### Testing

- [ ] Owner sees edit/delete buttons on their recipes
- [ ] Non-owner does not see edit/delete buttons
- [ ] My Recipes page shows only user's recipes
- [ ] Cannot edit non-owned recipes

#### Duration
- Frontend: 2-3 days
- **Total: 2-3 days**

---

### Phase 4: Account-Specific Sources

**Objective:** Users can connect their own external sources.

#### Backend Tasks

1. **Migration**
   - Remove global sources collection
   - Create account-specific sources collection
   - Migrate existing data (if applicable)

2. **API Endpoints**
   - Implement `/api/v1/accounts/me/sources/*` endpoints
   - OAuth flow endpoints for each provider
   - Token encryption/decryption

3. **Sync System**
   - Background sync jobs
   - Sync status tracking
   - Error handling

#### Frontend Tasks

1. **AccountSources Page**
   - List connected sources
   - Add/remove sources
   - View sync status

2. **OAuth Flow UI**
   - Connect source buttons
   - OAuth redirect handling
   - Success/error feedback

3. **Source-Aware Recipe List**
   - Show source information
   - Filter by source
   - Sync status indicators

4. **Navigation**
   - Add "My Sources" to menu
   - Remove old Sources pages

#### Testing

- [ ] Connect Google Drive
- [ ] List connected sources
- [ ] Sync recipes from source
- [ ] Remove source
- [ ] View sync status

#### Duration
- Backend: 3-5 days
- Frontend: 3-5 days
- **Total: 6-10 days**

---

### Phase 5: Authentication Integration

**Objective:** Complete authentication system integration.

#### Tasks

1. **AuthContext Enhancements**
   - Add token refresh logic
   - Add session timeout handling
   - Add auth state persistence

2. **ProtectedRoute Enhancements**
   - Add role-based access control (future)
   - Add fine-grained permissions (future)

3. **UI Components**
   - AuthButton component
   - User menu with logout
   - Session expiration warning

#### Testing

- [ ] Token refresh works
- [ ] Session timeout handling
- [ ] Multiple concurrent sessions

#### Duration
- Frontend: 2-3 days
- **Total: 2-3 days**

---

### Overall Implementation Timeline

| Phase | Feature | Duration | Priority | Status |
|-------|---------|----------|----------|--------|
| 1 | Authentication-Required Access | 2-5 days | High | ✅ Complete |
| 2 | Recipe Visibility | 5-7 days | High | ✅ Complete |
| 3 | Recipe Ownership UI | 2-3 days | High | ✅ Complete |
| 4 | Account-Specific Sources | 6-10 days | Medium | ✅ Complete |
| 5 | Authentication Integration | 2-3 days | Medium | Pending |

**Total Estimated Duration:** 17-28 days (3-6 weeks)

**Note:** Phases can be implemented incrementally. Phase 1 provides immediate value by restricting access to authenticated users only.

---

## Documentation Structure

### Root Documentation

```
recipes-manager-ui/
├── design/
│   ├── QUICK_START.md              # This document - Comprehensive overview
│   ├── README.md                   # Design documents overview
│   ├── FEATURE_ACCESS_CONTROL.md   # Access control design (NEW)
│   ├── SUMMARY.md                  # Summary of all design docs
│   └── ... (other design documents)
└── ...
```

### Design Documents

| Document | Purpose | Target Audience |
|----------|---------|-----------------|
| **QUICK_START.md** | Comprehensive overview (this file) | All |
| **FEATURE_ACCESS_CONTROL.md** | Access control & visibility design | Developers |
| **ADAPTATION_RECIPE_OWNERSHIP.md** | Recipe ownership UI changes | Developers |
| **ADAPTATION_ACCOUNT_SOURCES.md** | Account sources UI changes | Developers |
| **AUTHENTICATION_INTEGRATION.md** | Authentication architecture | Developers, Architects |
| **API_ADAPTATION_PLAN.md** | API client updates | Developers |
| **IMPLEMENTATION_ROADMAP.md** | Implementation timeline | Managers, Developers |
| **SUMMARY.md** | Quick summary of all docs | All |

### Backend Design Documents

```
recipes-manager/
└── design/
    ├── ARCHITECTURE.md              # Overall architecture
    ├── FEATURE_RECIPE_OWNERSHIP.md  # Recipe ownership backend
    └── FEATURE_ACCOUNT_SOURCES.md   # Account sources backend
```

---

## Quick Reference

### Key Concepts Summary

| Concept | Description |
|---------|-------------|
| **Authentication** | Keycloak OIDC with JWT tokens in HttpOnly cookies |
| **Authorization** | Route protection, ownership validation, visibility filtering |
| **Recipe Ownership** | Each recipe belongs to a user account (UUID) |
| **Recipe Visibility** | Public (all authenticated users) or Private (owner only) |
| **Account Sources** | Users connect their own external sources |

### API Endpoints Cheat Sheet

| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/api/v1/auth/status` | GET | No | Check auth status |
| `/api/v1/auth/keycloak/login` | GET | No | Initiate login |
| `/api/v1/auth/keycloak/register` | GET | No | Initiate registration |
| `/api/v1/auth/logout` | POST | Yes | Logout |
| `/api/v1/recipes` | GET | Yes | List accessible recipes |
| `/api/v1/recipes` | POST | Yes | Create recipe |
| `/api/v1/recipes/:id` | GET | Yes | Get recipe |
| `/api/v1/recipes/:id` | PUT | Yes | Update recipe (owner only) |
| `/api/v1/recipes/:id` | DELETE | Yes | Delete recipe (owner only) |
| `/api/v1/recipes/me` | GET | Yes | Get my recipes |
| `/api/v1/recipes/me/sources` | GET | Yes | Get my sources |
| `/api/v1/recipes/me/sources` | POST | Yes | Connect source |

### React Router Structure

```
/
├── /login (PublicRoute)
├── /signup (PublicRoute)
├── /oauth-callback (Public)
├── /401 (Public)
├── /health (Public)
└── /* (AppShell + ProtectedRoute)
    ├── /
    ├── /news
    ├── /recipes
    │   └── /:recipe
    ├── /my-recipes
    ├── /add
    ├── /rand
    ├── /src
    └── /account
        └── /sources
```

---

## Common Questions

### Q: Where should I start?
**A:** Read this document for overview, then check `FEATURE_ACCESS_CONTROL.md` for detailed implementation.

### Q: What's the most important feature?
**A:** Authentication-Required Access (Phase 1) - it's the foundation for all other features.

### Q: How do I test the changes?
**A:** See the Testing sections in each phase above. Use minikube with Keycloak enabled.

### Q: Can I implement features incrementally?
**A:** Yes! Phase 1 can be deployed independently. Each phase builds on the previous.

### Q: What about backward compatibility?
**A:** 
- Authentication-Required can be disabled via config flag
- Recipe visibility defaults to "public" for existing recipes
- No breaking changes to existing API contracts

### Q: How do I handle errors?
**A:** Use `ApiErrorBoundary` component and check HTTP status codes (401, 403, 404, 500).

### Q: What's the difference between 401 and 403?
**A:**
- **401 Unauthorized:** Missing or invalid authentication token
- **403 Forbidden:** Valid token but insufficient permissions (e.g., not owner)

### Q: Should I show private recipes in search results?
**A:** No. Search should only return recipes the user can access (public + their private recipes).

### Q: Can visibility be changed after creation?
**A:** Yes. Owner can update the visibility field at any time.

---

## Next Steps

### For Developers

1. **Read** this document thoroughly
2. **Read** `FEATURE_ACCESS_CONTROL.md` for detailed access control design
3. **Review** the implementation status in the tables above
4. **Start** with Phase 1 if not complete
5. **Test** each phase as you complete it

### For Project Managers

1. **Review** the implementation timeline
2. **Allocate** resources based on the estimated durations
3. **Prioritize** phases based on business needs
4. **Track** progress against the acceptance criteria
5. **Plan** deployment strategy

### For Testers

1. **Review** the testing sections for each phase
2. **Create** test plans based on acceptance criteria
3. **Set up** test environment with Keycloak
4. **Test** each phase independently
5. **Report** issues and verify fixes

---

## Document Statistics

| Metric | Value |
|--------|-------|
| Total Features | 5 |
| Total Phases | 5 |
| Total Backend Tasks | ~15 |
| Total Frontend Tasks | ~20 |
| Estimated Duration | 3-6 weeks |
| Files to Create | ~25 |
| Files to Modify | ~30 |

---

## Version History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-XX-XX | - | Initial version |
| 2.0 | 2025-XX-XX | - | Remodeled to comprehensive overview |

---

*For detailed implementation information, see the individual design documents in the `design/` folder.*
