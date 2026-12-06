# Feature: Access Control and Recipe Visibility (Frontend)

## Overview

This document describes the frontend implementation plan for the new access control system that:
1. **Restricts recipe access to authenticated users only**
2. **Enforces ownership-based permissions**
3. **Supports public/private recipe visibility**

This document complements the backend design in `recipes-manager/design/FEATURE_ACCESS_CONTROL.md`.

---

## Current State

### Authentication Flow

Currently, the frontend:
- ✅ Supports Keycloak authentication via redirect
- ✅ Has AuthContext for managing authentication state
- ✅ Has ProtectedRoute component for specific routes
- ✅ Has PublicRoute component for public routes
- ❌ **Does NOT protect all routes by default**
- ❌ **Does NOT redirect unauthenticated users from recipe pages**

### Route Structure

```
/                    → Home (public)
/recipes              → Recipes list (public)
/recipes/:id          → Recipe detail (public)
/my-recipes          → My recipes (protected)
/add                 → Add recipe (protected)
/login               → Login page (public)
/oauth-callback      → OAuth callback (public)
```

---

## Target State

### Phase 1: All Routes Require Authentication

**Goal:** Only logged-in users can access any recipe-related functionality.

#### Route Structure (After Phase 1)

```
/                    → Home (protected) ✨ CHANGED
/recipes              → Recipes list (protected) ✨ CHANGED
/recipes/:id          → Recipe detail (protected) ✨ CHANGED
/my-recipes          → My recipes (protected)
/add                 → Add recipe (protected)
/login               → Login page (public)
/oauth-callback      → OAuth callback (public)
```

#### Behavior

| Route | Authenticated | Unauthenticated |
|-------|--------------|----------------|
| `/login` | Redirect to `/` | Show login page |
| `/oauth-callback` | Process callback | Process callback |
| All others | Show content | Redirect to `/login?returnTo=<current>` |

---

## Implementation Plan

### Phase 1: Authentication-Required Access

#### 1. Update ProtectedRoute Component

**File:** `src/components/ProtectedRoute.tsx`

**Current Behavior:**
- Only protects specific routes (children wrapped in ProtectedRoute)
- Dev mode: Allows access when Keycloak disabled

**New Behavior:**
- Still protects specific routes
- But now **all main routes will be wrapped** in ProtectedRoute
- Dev mode: Still allows access when Keycloak disabled

**Changes:**
```tsx
// Current: Check if authenticated, redirect to login if not
// New: Same logic, but will be applied to all routes

// Add: Better handling of returnTo parameter
// Add: Support for showing loading state
```

#### 2. Update PublicRoute Component

**File:** `src/components/ProtectedRoute.tsx` (contains both)

**Current Behavior:**
- Allows access to children
- If authenticated, redirects to `/`

**New Behavior:**
- Only allow access to login/oauth-callback when unauthenticated
- If authenticated, redirect to `/` (or specified redirect)

**Changes:**
```tsx
export function PublicRoute({ 
  children, 
  redirectIfAuthenticated = '/',
}: PublicRouteProps) {
  const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();

  if (loading) {
    return null; // Or loading spinner
  }

  // In dev mode, allow access (Keycloak disabled)
  if (!isKeycloakEnabled()) {
    return <>{children}</>;
  }

  // If authenticated, redirect to home or specified path
  if (isAuthenticated()) {
    return <Navigate to={redirectIfAuthenticated} replace />;
  }

  // Only unauthenticated users get here
  return <>{children}</>;
}
```

#### 3. Update App Routing

**File:** `src/common/components/App.tsx`

**Current:**
```tsx
<Routes>
  <Route path="/" element={<Navigate to="/recipes" />} />
  <Route path="/recipes" element={<Recipes />} />
  <Route path="/my-recipes" element={<ProtectedRoute><MyRecipesPage /></ProtectedRoute>} />
  <Route path="/add" element={<ProtectedRoute><RecipeForm /></ProtectedRoute>} />
  <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
  <Route path="/oauth-callback" element={<OAuthCallbackPage />} />
</Routes>
```

**New:**
```tsx
<Routes>
  {/* Public routes (only accessible when NOT authenticated) */}
  <Route path="/login" element={<PublicRoute redirectIfAuthenticated="/"><LoginPage /></PublicRoute>} />
  <Route path="/oauth-callback" element={<OAuthCallbackPage />} />
  
  {/* All other routes require authentication */}
  <Route path="/" element={<ProtectedRoute><Navigate to="/recipes" /></ProtectedRoute>} />
  <Route path="/recipes" element={<ProtectedRoute><Recipes /></ProtectedRoute>} />
  <Route path="/recipes/:recipe" element={<ProtectedRoute><Recipes /></ProtectedRoute>} />
  <Route path="/my-recipes" element={<ProtectedRoute><MyRecipesPage /></ProtectedRoute>} />
  <Route path="/add" element={<ProtectedRoute><RecipeForm /></ProtectedRoute>} />
  <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
  <Route path="/account/sources" element={<ProtectedRoute><AccountSourcesPage /></ProtectedRoute>} />
  <Route path="/rand" element={<ProtectedRoute><RandomRecipe /></ProtectedRoute>} />
  <Route path="/health" element={<div>I am Up</div>} />
  <Route path="*" element={<ProtectedRoute><NotFoundPage /></ProtectedRoute>} />
</Routes>
```

#### 4. Update AuthContext

**File:** `src/context/AuthContext.tsx`

**Add Helper Functions:**
```tsx
// Add to AuthContextType interface
interface AuthContextType {
  // ... existing
  canAccess: (path: string) => boolean;
}

// Implementation
const canAccess = useCallback((path: string) => {
  // Always allow login and oauth-callback
  if (path === '/login' || path === '/oauth-callback') {
    return true;
  }
  
  // Dev mode: allow all
  if (!isKeycloakEnabled()) {
    return true;
  }
  
  // Check authentication
  return isAuthenticated();
}, [isAuthenticated, isKeycloakEnabled]);
```

#### 5. Update useRequireAuth Hook

**File:** `src/context/AuthContext.tsx`

**Current:**
```tsx
export function useRequireAuth(): { authenticated: boolean; loading: boolean } {
  const { isAuthenticated, loading, isKeycloakEnabled } = useAuth();

  if (loading) {
    return { authenticated: false, loading: true };
  }

  if (!isKeycloakEnabled()) {
    return { authenticated: true, loading: false };
  }

  return { authenticated: isAuthenticated(), loading };
}
```

**New:**
- Same logic, but can be used to show/hide UI elements
- Example: Hide "Add Recipe" button if not authenticated

#### 6. Add Error Boundary for 401/403

**File:** New file `src/components/AuthErrorBoundary.tsx`

```tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function AuthErrorBoundary({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  
  // This would be integrated with API error handling
  // When API returns 401/403, redirect to login
  
  return <>{children}</>;
}
```

#### 7. Update API Client Error Handling

**File:** `src/api/recipes.ts`

**Add error interceptor:**
```tsx
// Modify authenticatedFetch to handle 401/403
async function authenticatedFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const response = await fetch(input, {
    ...init,
    credentials: 'include',
  });

  // If 401 or 403, redirect to login
  if (response.status === 401 || response.status === 403) {
    // Store current path for redirect after login
    const currentPath = window.location.pathname;
    window.location.href = `/login?returnTo=${encodeURIComponent(currentPath)}`;
    throw new Error('Unauthorized');
  }

  return response;
}
```

#### 8. Update RecipeCard Component

**File:** `src/features/recipes/RecipeCard.tsx`

**Changes for Phase 2:**
- Add visibility badge
- Show owner information
- Disable edit/delete buttons for non-owners

```tsx
{recipe.ownerName && (
  <Chip 
    label={`Owner: ${recipe.ownerName}`} 
    size="small"
    variant="outlined"
  />
)}
{recipe.ownerName === user?.userId && (
  <Chip label="Editable" color="primary" size="small" />
)}
{recipe.visibility === 'private' && (
  <Chip label="Private" color="secondary" size="small" icon={<LockIcon />} />
)}
```

#### 9. Update RecipeForm Component

**File:** `src/features/recipes/RecipeForm.tsx`

**Changes for Phase 2:**
- Add visibility selector
- Validate ownership before editing

```tsx
// Add to form
const [visibility, setVisibility] = useState<Visibility>('public');

// In form submission
const handleSubmit = () => {
  const recipeData = {
    ...recipe,
    visibility,
  };
  if (editing) {
    updateRecipe(recipe.id, recipeData);
  } else {
    createRecipe(recipeData);
  }
};

// UI
<ToggleButtonGroup 
  value={visibility} 
  exclusive 
  onChange={(e, newVisibility) => setVisibility(newVisibility)}
>
  <ToggleButton value="public">Public</ToggleButton>
  <ToggleButton value="private">Private</ToggleButton>
</ToggleButtonGroup>
```

#### 10. Update Types

**File:** `src/api/types.ts`

**Add Visibility Type:**
```tsx
export type Visibility = 'public' | 'private';

export interface Recipe {
  id: string;
  name: string;
  description: string;
  servings: number;
  components: RecipeComponent[];
  pictureLink: string[];
  owner?: AccID;
  ownerName?: string;
  visibility?: Visibility;  // NEW
}
```

**File:** `src/common/types.ts`

```tsx
export interface Recipe extends Omit<ApiRecipe, 'id' | 'pictureLink' | 'owner' | 'ownerName' | 'visibility'> {
  id?: RecipeId;
  pictureLink?: string[] | null;
  owner?: string;
  ownerName?: string;
  visibility?: Visibility;  // NEW
}

export type Visibility = 'public' | 'private';
```

---

### Phase 2: Recipe Visibility

#### 11. Update RecipeDialog

**File:** `src/features/recipes/RecipeDialog.tsx`

**Changes:**
- Show visibility status
- Allow editing visibility (if owner)
- Disable editing for non-owners

```tsx
// Check if current user is owner
const isOwner = user?.userId === props.recipe.owner;

// Only show edit button if owner
{isOwner && (
  <Button onClick={handleEdit}>Edit</Button>
)}

// Show visibility
<Typography>
  Visibility: {props.recipe.visibility === 'private' ? 'Private' : 'Public'}
</Typography>
```

#### 12. Update Recipes List

**File:** `src/features/recipes/Recipes.tsx`

**Changes:**
- Filter recipes based on visibility (if needed)
- Show visibility indicators

```tsx
// All recipes from API are already filtered by backend
// Just display them with visibility indicators
```

#### 13. Add Loading States

**File:** `src/context/AuthContext.tsx`

**Improve loading handling:**
```tsx
// Show loading spinner while checking auth
if (loading) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
      <CircularProgress />
    </Box>
  );
}
```

---

## API Contract

### Backend Expectations

**Phase 1:**
- All recipe endpoints return `401 Unauthorized` if no token
- All recipe endpoints return `403 Forbidden` if token is invalid/expired
- `/api/v1/auth/status` returns authentication status
- `/api/v1/auth/keycloak/login` redirects to Keycloak

**Phase 2:**
- `POST /api/v1/recipes` accepts `visibility` field
- `PUT /api/v1/recipes/:id` accepts `visibility` field
- `GET /api/v1/recipes` returns only accessible recipes
- `GET /api/v1/recipes/:id` returns 403 if user cannot access
- `PUT /api/v1/recipes/:id` returns 403 if user is not owner
- `DELETE /api/v1/recipes/:id` returns 403 if user is not owner

### Frontend API Client Changes

**File:** `src/api/recipes.ts`

```tsx
// Update createRecipe
export async function createRecipe(recipe: Recipe): Promise<ApiRecipe> {
  const response = await authenticatedFetch(`${API_BASE_URL}/recipes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...recipe,
      // Remove UI-only fields
      id: undefined,
      owner: undefined,
      ownerName: undefined,
    }),
  });
  // ... handle response
}

// Update updateRecipe
export async function updateRecipe(recipeId: string, recipe: Recipe): Promise<void> {
  const response = await authenticatedFetch(`${API_BASE_URL}/recipes/${recipeId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...recipe,
      // Remove UI-only fields
      id: undefined,
      owner: undefined,
      ownerName: undefined,
    }),
  });
  // ... handle response
}
```

---

## Error Handling

### 401 Unauthorized

**Cause:** Missing or invalid authentication token

**Frontend Response:**
- Redirect to `/login?returnTo=<current-path>`
- Clear any local auth state
- Show loading state during redirect

**Example:**
```tsx
// In API error handler
if (error.status === 401) {
  const currentPath = window.location.pathname;
  window.location.href = `/login?returnTo=${encodeURIComponent(currentPath)}`;
}
```

### 403 Forbidden

**Cause:** Valid token but insufficient permissions (e.g., not owner)

**Frontend Response:**
- Show error message: "You don't have permission to access this resource"
- For edit/delete actions: Show "You can only edit your own recipes"
- Optionally redirect to home or login

**Example:**
```tsx
if (error.status === 403) {
  // Check if it's an ownership issue
  if (error.message.includes('own recipes')) {
    toast.error('You can only edit your own recipes');
  } else {
    toast.error('You do not have permission to access this resource');
  }
}
```

---

## Testing Strategy

### Unit Tests

1. **ProtectedRoute**
   - Render with authenticated user → shows children
   - Render with unauthenticated user → redirects to login
   - Render in dev mode → shows children

2. **PublicRoute**
   - Render with authenticated user → redirects to home
   - Render with unauthenticated user → shows children
   - Render in dev mode → shows children

3. **AuthContext**
   - isAuthenticated returns correct value
   - isKeycloakEnabled returns correct value
   - Loading states work correctly

### Integration Tests

1. **Routing**
   - Access / → redirects to /recipes → redirects to /login
   - Access /recipes → redirects to /login
   - Access /login → shows login page
   - After login → redirects to returnTo path

2. **API Calls**
   - Unauthenticated fetch → returns 401
   - Unauthenticated createRecipe → redirects to login
   - Authenticated fetch → returns data

3. **Visibility**
   - Create public recipe → visible to all
   - Create private recipe → visible only to owner
   - Edit recipe → only owner can edit

### E2E Tests

1. **User Flow**
   - Unauthenticated user visits / → redirected to login
   - User logs in → redirected to /recipes
   - User can view recipes
   - User creates recipe → recipe appears in list
   - User logs out → redirected to login

2. **Multi-User**
   - User A creates private recipe
   - User B cannot see User A's private recipe
   - User A can see their own private recipe
   - User A creates public recipe
   - User B can see User A's public recipe

---

## Migration Guide

### For Existing Code

1. **No Breaking Changes**
   - Backend: Feature disabled by default
   - Frontend: Current behavior maintained until routing changes

2. **Gradual Rollout**
   - Deploy backend changes first
   - Test with feature disabled
   - Enable feature flag
   - Deploy frontend changes
   - Test end-to-end

3. **Fallback**
   - Can disable feature via configuration
   - Can revert to old behavior if issues arise

### For Phase 2

1. **Database**
   - Add `visibility` field with default value
   - Existing recipes will have `visibility: null` or `visibility: "public"`

2. **Backend**
   - Handle null visibility as "public"
   - Gradually migrate to explicit values

3. **Frontend**
   - Handle missing visibility field
   - Default to "public" for display

---

## Open Questions

1. **Should we show a preview of recipes to unauthenticated users?**
   - No (require authentication)
   - Yes, with blurred content and login prompt

2. **Should the recipes count endpoint be public?**
   - Recommendation: Make it public (useful for stats)
   - Alternative: Require authentication

3. **How to handle direct links to private recipes?**
   - Return 404 (don't reveal existence)
   - Return 403 (reveal existence but deny access)
   - Recommendation: 403 with generic message

4. **Should we cache recipe visibility?**
   - No (simple implementation)
   - Yes (performance optimization)

5. **Should we show "Login to view" instead of redirecting immediately?**
   - Show button/link to login
   - Redirect immediately
   - Recommendation: Redirect immediately with returnTo

---

## Dependencies

1. **Backend Changes**
   - Must be implemented first
   - Authentication middleware must be working
   - Recipe ownership must be tracked

2. **Keycloak Integration**
   - Must be configured correctly
   - Token validation must be working

3. **Current Routing**
   - Must be stable before changes

---

## Next Steps

1. ✅ Create design documents (this document)
2. Review with team
3. Implement backend Phase 1 changes
4. Implement frontend Phase 1 changes
5. Test Phase 1
6. Deploy Phase 1
7. Implement backend Phase 2 changes
8. Implement frontend Phase 2 changes
9. Test Phase 2
10. Deploy Phase 2

---

## Related Documents

- Backend Design: `recipes-manager/design/FEATURE_ACCESS_CONTROL.md`
- Deployment Design: `recipes-manager-deployment/design/FEATURE_ACCESS_CONTROL.md`
- Authentication Integration: `recipes-manager-ui/design/AUTHENTICATION_INTEGRATION.md`
- Recipe Ownership: `recipes-manager-ui/design/ADAPTATION_RECIPE_OWNERSHIP.md`

---

## Appendices

### Example: Complete Route Structure with ProtectedRoute

```tsx
function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <AppShell>
          <Routes>
            {/* Public routes (only for unauthenticated users) */}
            <Route 
              path="/login" 
              element={<PublicRoute redirectIfAuthenticated="/"><LoginPage /></PublicRoute>} 
            />
            <Route 
              path="/oauth-callback" 
              element={<OAuthCallbackPage />} 
            />
            
            {/* Protected routes (all require authentication) */}
            <Route path="/" element={<ProtectedRoute><Navigate to="/recipes" /></ProtectedRoute>} />
            <Route path="/recipes" element={<ProtectedRoute><Recipes /></ProtectedRoute>} />
            <Route path="/recipes/:recipe" element={<ProtectedRoute><Recipes /></ProtectedRoute>} />
            <Route path="/my-recipes" element={<ProtectedRoute><MyRecipesPage /></ProtectedRoute>} />
            <Route path="/add" element={<ProtectedRoute><RecipeForm /></ProtectedRoute>} />
            <Route path="/rand" element={<ProtectedRoute><RandomRecipe /></ProtectedRoute>} />
            <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
            <Route path="/account/sources" element={<ProtectedRoute><AccountSourcesPage /></ProtectedRoute>} />
            <Route path="/health" element={<div>I am Up</div>} />
            
            {/* 404 for protected routes */}
            <Route path="*" element={<ProtectedRoute><NotFoundPage /></ProtectedRoute>} />
          </Routes>
        </AppShell>
      </AuthProvider>
    </HashRouter>
  );
}
```

### Example: Recipe Visibility Selector

```tsx
function VisibilitySelector({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  return (
    <FormControl>
      <FormLabel>Visibility</FormLabel>
      <RadioGroup row value={value} onChange={(e) => onChange(e.target.value as Visibility)}>
        <FormControlLabel 
          value="public" 
          control={<Radio />} 
          label="Public - Visible to all logged-in users" 
        />
        <FormControlLabel 
          value="private" 
          control={<Radio />} 
          label="Private - Only visible to you" 
        />
      </RadioGroup>
    </FormControl>
  );
}
```

### Example: Ownership Check in RecipeCard

```tsx
function RecipeCard({ recipe }: { recipe: Recipe }) {
  const { userId } = useAuth();
  const isOwner = userId === recipe.owner;
  
  return (
    <Card>
      <CardHeader title={recipe.name} />
      <CardContent>
        {recipe.ownerName && (
          <Chip label={`By: ${recipe.ownerName}`} />
        )}
        {recipe.visibility === 'private' && (
          <Chip label="Private" color="secondary" />
        )}
        {isOwner && (
          <Chip label="Your Recipe" color="primary" />
        )}
      </CardContent>
      {isOwner && (
        <CardActions>
          <Button onClick={handleEdit}>Edit</Button>
          <Button onClick={handleDelete} color="error">Delete</Button>
        </CardActions>
      )}
    </Card>
  );
}
```
