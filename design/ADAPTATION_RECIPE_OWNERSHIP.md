# UI Adaptation: Recipe Ownership

## Overview

The backend has implemented recipe ownership, where every recipe is associated with an authenticated account. This document outlines the UI changes required to adapt to this new model.

### Backend Changes Summary

From the backend design documents:
- Each `Recipe` now has an `Owner` field of type `AccID` (UUID)
- **Create (POST)**: Requires authentication, owner is automatically set to the authenticated user
- **Update (PUT)**: Requires authentication, only the owner can update (403 Forbidden otherwise)
- **Delete (DELETE)**: Requires authentication, only the owner can delete (403 Forbidden otherwise)
- **Read (GET)**: Public access allowed - anyone can view recipes
- New endpoint: `GET /api/v1/recipes/me` returns only recipes owned by the authenticated user
- API now includes owner information in recipe responses

### Current UI State

The current UI:
- Uses `fetch()` without credentials for most operations
- Does not send authentication tokens
- Has an Account page that shows auth status
- Has Keycloak login functionality in `api/auth.ts`
- Recipe forms allow creation without authentication
- Recipe editing/deleting doesn't check ownership

---

## Required UI Changes

### 1. Authentication State Management

#### Problem
The UI needs to know the authentication status to:
- Show/hide create/edit/delete buttons
- Display appropriate messages
- Handle 401/403 errors gracefully

#### Solution: Create Auth Context

Create a new context to manage authentication state globally:

**New File**: `src/context/AuthContext.tsx`

```typescript
import React, { createContext, useContext, useEffect, useState } from 'react';
import { getAuthStatus, redirectToLogin } from '../api/auth';
import type { AuthStatus } from '../api/auth';

interface AuthContextType {
  status: AuthStatus | null;
  loading: boolean;
  refresh: () => Promise<void>;
  isAuthenticated: () => boolean;
  isKeycloakEnabled: () => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAuthStatus = async () => {
    try {
      const authStatus = await getAuthStatus();
      setStatus(authStatus);
    } catch (error) {
      console.error('Failed to fetch auth status:', error);
      setStatus({ keycloakEnabled: false, authenticated: false });
    } finally {
      setLoading(false);
    }
  };

  const refresh = async () => {
    setLoading(true);
    await fetchAuthStatus();
  };

  const isAuthenticated = () => {
    return status?.authenticated === true;
  };

  const isKeycloakEnabled = () => {
    return status?.keycloakEnabled === true;
  };

  useEffect(() => {
    fetchAuthStatus();
  }, []);

  return (
    <AuthContext.Provider value={{ status, loading, refresh, isAuthenticated, isKeycloakEnabled }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
```

**Wrap App with AuthProvider**:

In `src/common/components/App.tsx`:
```typescript
import { AuthProvider } from '../../context/AuthContext';

function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <AppShell>
          {/* Routes */}
        </AppShell>
      </AuthProvider>
    </HashRouter>
  );
}
```

---

### 2. Protected Routes

#### Problem
Users should not be able to access pages that require authentication without being logged in.

#### Solution: Create ProtectedRoute Component

**New File**: `src/common/components/ProtectedRoute.tsx`

```typescript
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth: boolean;
}

export function ProtectedRoute({ children, requireAuth }: ProtectedRouteProps) {
  const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();
  const location = useLocation();

  // If loading, show loading state or pass through
  if (loading) {
    return <div>Loading...</div>;
  }

  // If Keycloak is disabled (dev mode), allow all access
  if (!isKeycloakEnabled()) {
    return <>{children}</>;
  }

  // If authentication is required but user is not authenticated
  if (requireAuth && !isAuthenticated()) {
    // Redirect to login, with returnTo parameter
    return <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname)}`} />;
  }

  return <>{children}</>;
}
```

**Update Routes**:

In `src/common/components/App.tsx`:
```typescript
import { ProtectedRoute } from './ProtectedRoute';

// Wrap protected routes
<Route path="/add" element={
  <ProtectedRoute requireAuth={true}>
    <RecipeForm />
  </ProtectedRoute>
} />
<Route path="/recipes/:recipe" element={
  <ProtectedRoute requireAuth={false}>
    <Recipes />
  </ProtectedRoute>
} />
```

---

### 3. API Client Updates

#### Problem
Current API calls don't include credentials, and error handling doesn't account for 401/403 responses.

#### Solution: Update API Functions

**Update**: `src/api/recipes.ts`

Add credentials to requests that require authentication:

```typescript
/**
 * Create a new recipe.
 * POST /api/v1/recipes → 201 on success
 * Requires authentication
 */
export async function createRecipe(recipe: Recipe): Promise<ApiRecipe> {
  try {
    const response = await fetch(`${API_BASE_URL}/recipes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(recipe),
      credentials: 'include', // Send cookies for authentication
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to create recipe: HTTP ${response.status}: ${errorText}`);
    }

    return await checkResponse<ApiRecipe>(response, validateRecipe);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Update an existing recipe.
 * PUT /api/v1/recipes/:id → 204 No Content on success
 * Requires authentication and ownership
 */
export async function updateRecipe(recipeId: string, recipe: Recipe): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/recipes/${recipeId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(recipe),
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      // Enhanced error messages for auth failures
      if (response.status === 401) {
        throw new Error('Authentication required. Please log in.');
      }
      if (response.status === 403) {
        throw new Error('You do not have permission to edit this recipe.');
      }
      throw new Error(`Failed to update recipe: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Delete a recipe by ID.
 * DELETE /api/v1/recipes/:id → 204 No Content on success
 * Requires authentication and ownership
 */
export async function deleteRecipe(recipeId: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/recipes/${recipeId}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      if (response.status === 401) {
        throw new Error('Authentication required. Please log in.');
      }
      if (response.status === 403) {
        throw new Error('You do not have permission to delete this recipe.');
      }
      throw new Error(`Failed to delete recipe: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get recipes owned by the current user.
 * GET /api/v1/recipes/me → ApiRecipe[]
 * Requires authentication
 */
export async function getMyRecipes(): Promise<ApiRecipe[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/recipes/me`, {
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      if (response.status === 401) {
        throw new Error('Authentication required. Please log in.');
      }
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    return data as ApiRecipe[];
  } catch (error) {
    return handleApiError(error);
  }
}
```

**Update Type Definitions**:

In `src/api/types.ts`, add owner field to Recipe:

```typescript
export interface Recipe {
  id: string;
  name: string;
  description: string;
  servings: number;
  components: RecipeComponent[];
  pictureLink: string[];
  owner?: string; // NEW: Owner account ID (UUID)
}
```

In `src/common/types.ts`, update the UI Recipe type:

```typescript
import type { Recipe as ApiRecipe } from '../api/types';
export interface Recipe extends Omit<ApiRecipe, 'id' | 'pictureLink' | 'owner'> {
  id?: RecipeId;
  pictureLink?: string[] | null;
  owner?: string; // NEW: Owner account ID
}
```

---

### 4. Type Updates

#### Update: `src/api/types.ts`

Add owner field to Recipe interface:

```typescript
export interface Recipe {
  id: string;
  name: string;
  description: string;
  servings: number;
  components: RecipeComponent[];
  pictureLink: string[];
  owner?: string; // NEW: Owner account ID (UUID)
}
```

#### Update: `src/common/types.ts`

Update Recipe type to include owner:

```typescript
import type { Recipe as ApiRecipe } from '../api/types';
export interface Recipe extends Omit<ApiRecipe, 'id' | 'pictureLink'> {
  id?: RecipeId;
  pictureLink?: string[] | null;
  // owner is inherited from ApiRecipe
}
```

---

### 5. Recipe Card Updates

#### Problem
Recipe cards need to show ownership information and conditionally display edit/delete buttons.

#### Solution: Update RecipeCard Component

**Update**: `src/features/recipes/RecipeCard.tsx`

```typescript
import { useAuth } from '../../context/AuthContext';

// In RecipeCard component:
const { isAuthenticated, isKeycloakEnabled } = useAuth();

// In handleDelete function:
const handleDelete = () => {
  if (recipe?.id === undefined) {
    return;
  }

  const recipeId = String(recipe.id);
  deleteRecipe(recipeId)
    .then(() => props.onDeleteRecipe?.(recipeId))
    .catch(err => {
      console.error(err);
      setLastError(err.message || "Could not delete recipe. Try again later...");
    });
}

// In render, conditionally show edit/delete buttons:
<RecipeMenu 
  open={open} 
  onListKeyDown={handleListKeyDown} 
  menuRef={anchorRef} 
  onEdit={handleEdit} 
  onDelete={isKeycloakEnabled() && isAuthenticated() ? handleDelete : undefined}
  onClose={handleClose} 
  onFindSimilar={handleSimilar} 
  onOpen={handleOpen}
  canEdit={isKeycloakEnabled() ? (recipe?.owner === currentUserId) : true}
  canDelete={isKeycloakEnabled() ? (recipe?.owner === currentUserId) : true}
/>
```

**Update RecipeMenu Component**:

In `src/features/recipes/RecipeMenu.tsx`, add conditional rendering:

```typescript
interface RecipeMenuProps {
  open: boolean;
  onListKeyDown: React.KeyboardEventHandler;
  menuRef: React.RefObject<HTMLButtonElement>;
  onEdit: () => void;
  onDelete: (() => void) | undefined;
  onClose: (event: MouseEvent | TouchEvent) => void;
  onFindSimilar: () => void;
  onOpen: () => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function RecipeMenu(props: RecipeMenuProps) {
  // Filter out undefined handlers
  const menuItems = [
    { label: 'Open', action: props.onOpen, icon: <LaunchIcon /> },
    { label: 'Expand/Collapse', action: props.onOpen, icon: <ExpandMoreIcon /> },
    ...(props.canEdit ? [{ label: 'Edit', action: props.onEdit, icon: <EditIcon /> }] : []),
    ...(props.canDelete && props.onDelete ? [{ label: 'Delete', action: props.onDelete, icon: <DeleteIcon /> }] : []),
    { label: 'Find Similar', action: props.onFindSimilar, icon: <SearchIcon /> },
  ];

  return (
    <Menu
      anchorEl={props.menuRef.current}
      open={props.open}
      onClose={props.onClose}
      onListKeyDown={props.onListKeyDown}
    >
      {menuItems.map((item, index) => (
        <MenuItem key={index} onClick={() => { item.action(); props.onClose(new MouseEvent('click')); }}>
          <ListItemIcon>{item.icon}</ListItemIcon>
          <ListItemText>{item.label}</ListItemText>
        </MenuItem>
      ))}
    </Menu>
  );
}
```

#### Display Owner AccID

**Requirement**: Show the owner's AccID (account ID UUID) in the recipe card for transparency.

**Solution**: Add owner display to RecipeCard:

```typescript
// In RecipeCard component, add owner display in CardHeader:
<CardHeader
  key={keyName("cardheader")}
  title={recipe != null ? recipe.name : ""}
  subheader={recipe?.owner ? `Owner: ${recipe.owner}` : "Recipe"}
  style={{ backgroundColor: "#2196f3" }}
  action={/* ... existing action buttons ... */}
/>

// Alternatively, add it in the CardContent:
{recipe?.owner && (
  <Chip
    label={`Owner: ${recipe.owner}`}
    size="small"
    variant="outlined"
    style={{ marginBottom: '8px' }}
  />
)}
```

**Note**: For now, displaying the raw AccID (UUID string) is acceptable. In the future, this could be enhanced to show the user's name or email by:
1. Fetching user info from `/api/v1/accounts/{accountId}` (if endpoint exists)
2. Storing a mapping of AccID to display name in the app state
3. Using a user cache that maps AccIDs to user details

For Phase 1, the raw UUID is sufficient and meets the requirement.

---

### 6. Recipe Form Updates

#### Problem
Recipe form needs to handle authentication and show appropriate messages.

#### Solution: Update RecipeForm Component

**Update**: `src/features/recipes/RecipeForm.tsx`

```typescript
import { useAuth, useNavigate } from 'react-router-dom';

export function RecipeForm(props: RecipeFormProps) {
  const { isAuthenticated, isKeycloakEnabled } = useAuth();
  const navigate = useNavigate();

  // Check authentication before allowing submission
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (isKeycloakEnabled() && !isAuthenticated()) {
      // Redirect to login with returnTo
      redirectToLogin('/add');
      event.preventDefault();
      return;
    }

    handleSubmitStart();
    createRecipe(recipe)
      .then(() => {
        setSubmitSuccess(true);
        props.onRecipesChange?.();
        refreshRecipeCount();
      })
      .catch((err) => {
        console.error(err);
        setSubmitSuccess(false);
        // Show error message to user
        setErrorMessage(err.message);
      })
      .finally(() => setSubmitting(false));
    event.preventDefault();
  }

  // Show warning if not authenticated
  if (isKeycloakEnabled() && !isAuthenticated()) {
    return (
      <Container>
        <Alert severity="warning">
          Please <Button onClick={() => redirectToLogin('/add')}>log in</Button> to create recipes.
        </Alert>
      </Container>
    );
  }

  return (
    // ... existing form
  );
}
```

---

### 7. Recipes List Updates

#### Problem
Users need to see their own recipes and filter by ownership.

#### Solution: Add Filter Options

**Update**: `src/features/recipes/Recipes.tsx`

```typescript
import { useAuth } from '../../context/AuthContext';
import { getMyRecipes } from '../../api/recipes';

export function Recipes(props: RecipesProps) {
  const { isAuthenticated, isKeycloakEnabled } = useAuth();
  const [viewMode, setViewMode] = useState<'all' | 'mine'>('all');

  // Add new function to fetch user's recipes
  const getUserRecipesList = () => {
    if (!isKeycloakEnabled() || !isAuthenticated()) {
      setRecipes([]);
      return;
    }
    loading.current = true;
    getMyRecipes()
      .then(recipes => refreshRecipesIfChanged(recipes.map(r => r.id)))
      .catch(err => console.error('Failed to fetch my recipes:', err))
      .finally(() => loading.current = false);
  }

  const refreshRecipes = () => {
    if (viewMode === 'mine' && isAuthenticated()) {
      getUserRecipesList();
    } else {
      // Existing logic for all recipes
      if (shouldSearch()) {
        getSearchedRecipes();
      } else if (shouldGetSimilarResults()) {
        getSimilarRecipesList();
      } else if (shouldGetAllRecipes()) {
        getAllRecipesList();
      } else if (recipe !== undefined) {
        refreshRecipesIfChanged([recipe]);
      }
    }
  }

  // Add view mode toggle
  const renderViewToggle = () => {
    if (!isKeycloakEnabled()) {
      return null;
    }
    return (
      <ToggleButtonGroup
        value={viewMode}
        exclusive
        onChange={(e, newMode) => {
          if (newMode !== null) {
            setViewMode(newMode);
          }
        }}
      >
        <ToggleButton value="all">All Recipes</ToggleButton>
        <ToggleButton value="mine" disabled={!isAuthenticated()}>My Recipes</ToggleButton>
      </ToggleButtonGroup>
    );
  }

  return (
    <>
      <PageHeader pageName={textFromContext(texts, 'recipesPageHeading')} />
      {renderViewToggle()}
      {/* Rest of component */}
    </>
  );
}
```

---

### 8. Recipe Dialog Updates

#### Problem
Edit dialog needs to check if user can edit the recipe.

#### Solution: Update RecipeDialog Component

**Update**: `src/features/recipes/RecipeDialog.tsx`

```typescript
import { useAuth } from '../../context/AuthContext';

interface RecipeDialogProps {
  recipe: Recipe;
  open: boolean;
  onClose: () => void;
}

// Add canEdit prop or check inside component
function canEditRecipe(recipe: Recipe): boolean {
  const { isAuthenticated, isKeycloakEnabled } = useAuth();
  
  // In dev mode, allow editing
  if (!isKeycloakEnabled()) {
    return true;
  }
  
  // If not authenticated, cannot edit
  if (!isAuthenticated()) {
    return false;
  }
  
  // Check if recipe has owner and if it matches current user
  // Note: We need to get current user ID from auth context
  // This requires extending AuthContext to include user info
  return false; // Placeholder - needs user ID
}

export class RecipeDialog extends Component<RecipeDialogProps, RecipeDialogState> {
  // ... existing code

  submitRecipe = (): void => {
    if (!canEditRecipe(this.state.recipe)) {
      // Show error
      return;
    }
    this.setState({ loading: true });
    updateRecipe(String(this.state.recipe.id), this.state.recipe)
      .then(() => this.props.onClose())
      .catch((err) => {
        console.error(err);
        // Show error message
      })
      .finally(() => this.setState({ loading: false }));
  }
}
```

---

### 9. Error Handling Improvements

#### Problem
Users need clear feedback when they try to perform actions they're not authorized for.

#### Solution: Create Error Boundary/Notification System

**New File**: `src/common/components/ErrorNotification.tsx`

```typescript
import React, { createContext, useContext, useState } from 'react';
import { Alert, AlertColor, Snackbar } from '@mui/material';

interface ErrorNotificationContextType {
  showError: (message: string) => void;
  showSuccess: (message: string) => void;
  showWarning: (message: string) => void;
}

const ErrorNotificationContext = createContext<ErrorNotificationContextType | undefined>(undefined);

interface Notification {
  message: string;
  severity: AlertColor;
  open: boolean;
}

export function ErrorNotificationProvider({ children }: { children: React.ReactNode }) {
  const [notification, setNotification] = useState<Notification>({ 
    message: '', 
    severity: 'error', 
    open: false 
  });

  const showError = (message: string) => {
    setNotification({ message, severity: 'error', open: true });
  };

  const showSuccess = (message: string) => {
    setNotification({ message, severity: 'success', open: true });
  };

  const showWarning = (message: string) => {
    setNotification({ message, severity: 'warning', open: true });
  };

  const handleClose = () => {
    setNotification({ ...notification, open: false });
  };

  return (
    <ErrorNotificationContext.Provider value={{ showError, showSuccess, showWarning }}>
      {children}
      <Snackbar 
        open={notification.open} 
        autoHideDuration={6000} 
        onClose={handleClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert onClose={handleClose} severity={notification.severity} sx={{ width: '100%' }}>
          {notification.message}
        </Alert>
      </Snackbar>
    </ErrorNotificationContext.Provider>
  );
}

export function useErrorNotification() {
  const context = useContext(ErrorNotificationContext);
  if (context === undefined) {
    throw new Error('useErrorNotification must be used within an ErrorNotificationProvider');
  }
  return context;
}
```

**Wrap App with ErrorNotificationProvider**:

In `src/common/components/App.tsx`:
```typescript
import { ErrorNotificationProvider } from './ErrorNotification';

function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <ErrorNotificationProvider>
          <AppShell>
            {/* Routes */}
          </AppShell>
        </ErrorNotificationProvider>
      </AuthProvider>
    </HashRouter>
  );
}
```

**Use in Components**:

```typescript
import { useErrorNotification } from '../../common/components/ErrorNotification';

const { showError, showSuccess } = useErrorNotification();

// In delete handler:
.catch(err => {
  showError(err.message || "Could not delete recipe");
});

// In create handler:
.then(() => {
  showSuccess('Recipe created successfully!');
});
```

---

### 10. Account Page Enhancements

#### Problem
Account page needs to show more information about the user and their recipes.

#### Solution: Update Account Component

**Update**: `src/common/components/Account.tsx`

```typescript
import { useAuth } from '../context/AuthContext';
import { getMyRecipes } from '../api/recipes';
import { Button, Card, CardContent, Container, Typography, List, ListItem, ListItemText } from '@mui/material';

export function Account() {
  const { status, loading, isAuthenticated, isKeycloakEnabled } = useAuth();
  const [recipeCount, setRecipeCount] = useState<number | null>(null);

  const fetchRecipeCount = async () => {
    if (isAuthenticated()) {
      try {
        const recipes = await getMyRecipes();
        setRecipeCount(recipes.length);
      } catch (error) {
        console.error('Failed to fetch my recipes:', error);
      }
    }
  };

  useEffect(() => {
    if (!loading) {
      fetchRecipeCount();
    }
  }, [loading, isAuthenticated]);

  if (loading) {
    return <Container maxWidth="sm" sx={{ paddingTop: '2rem' }}>Loading...</Container>;
  }

  return (
    <Container maxWidth="sm" sx={{ paddingTop: '2rem' }}>
      <Card>
        <CardContent>
          <Typography variant="h5" gutterBottom>
            Account
          </Typography>
          
          <Typography variant="subtitle1" gutterBottom>
            Authentication Status
          </Typography>
          <List dense>
            <ListItem>
              <ListItemText 
                primary="Keycloak" 
                secondary={isKeycloakEnabled() ? 'Enabled' : 'Disabled (Dev Mode)'} 
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Status" 
                secondary={isAuthenticated() ? 'Authenticated' : 'Not authenticated'} 
              />
            </ListItem>
          </List>

          {isAuthenticated() && (
            <>
              <Typography variant="subtitle1" gutterBottom sx={{ mt: 2 }}>
                Your Recipes
              </Typography>
              <List dense>
                <ListItem>
                  <ListItemText 
                    primary="Total Recipes" 
                    secondary={recipeCount !== null ? recipeCount : 'Loading...'} 
                  />
                </ListItem>
              </List>
              
              <Button 
                variant="contained" 
                color="primary" 
                onClick={() => navigate('/recipes?view=mine')}
                sx={{ mt: 2 }}
              >
                View My Recipes
              </Button>
            </>
          )}

          {!isAuthenticated() && isKeycloakEnabled() && (
            <Button onClick={() => redirectToLogin()}>Log In</Button>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
```

---

## Implementation Plan

### Phase 1: Authentication Foundation (High Priority)
1. Create AuthContext and wrap App ✅
2. Create ProtectedRoute component ✅
3. Update API functions to include credentials ✅
4. Add enhanced error handling for 401/403 ✅

### Phase 2: Type System Updates (High Priority)
1. Add owner field to Recipe types ✅
2. Update all components that use Recipe type ✅

### Phase 3: UI Component Updates (Medium Priority)
1. Update RecipeForm to check authentication ✅
2. Update RecipeCard to show ownership and conditional actions ✅
3. Update Recipes list to support "My Recipes" view ✅
4. Update RecipeDialog to check edit permissions ✅
5. Enhance Account page with recipe info ✅

### Phase 4: Error Handling & UX (Medium Priority)
1. Create ErrorNotification system ✅
2. Add loading states for authenticated operations ✅
3. Add appropriate feedback messages ✅

### Phase 5: Testing & Polish (Low Priority)
1. Test all authentication flows
2. Test all recipe operations
3. Handle edge cases (expired sessions, etc.)
4. Polish UI/UX

---

## Acceptance Criteria

- [ ] Users cannot create recipes without authentication (when Keycloak enabled)
- [ ] Users cannot edit/delete recipes they don't own (when Keycloak enabled)
- [ ] Users can view all recipes (public read access)
- [ ] Users can view their own recipes specifically
- [ ] **UI shows owner AccID for each recipe** (raw UUID is acceptable)
- [ ] Edit/Delete buttons are hidden or disabled when user lacks permission
- [ ] Error messages are clear and actionable
- [ ] Loading states are shown during async operations
- [ ] Dev mode (Keycloak disabled) still works for development
- [ ] All existing functionality remains intact

---

## Backward Compatibility

### Dev Mode
- When `keycloak.enabled=false`, authentication is bypassed
- All users share the zero `AccID` as owner
- UI should detect this and allow all operations
- Useful for local development and testing

### Public Read Access
- GET requests to recipe endpoints remain public
- Users can browse recipes without logging in
- Only mutations require authentication

---

## Open Questions

1. **Should we show owner information in the UI?**
   - Pro: Transparency, users know who owns what
   - Con: Privacy concerns, clutter
   - Suggestion: Show owner name if available, or "Anonymous" for system recipes

2. **How to handle expired sessions?**
   - Option A: Redirect to login automatically
   - Option B: Show error message and prompt user to login
   - Suggestion: Option B with a "Log In" button

3. **Should we show a login prompt on the homepage?**
   - Pro: Encourages authentication
   - Con: May be intrusive
   - Suggestion: Show a subtle banner when not authenticated

4. **How to handle the current "My Recipes" text in the drawer?**
   - Currently shows "My Recipes" with a badge
   - Should this show all recipes or only user's recipes?
   - Suggestion: Change to "Recipes" and add filter for "My Recipes"

---

## References

- [Backend Recipe Ownership Design](../../recipes-manager/design/FEATURE_RECIPE_OWNERSHIP.md)
- [Backend Architecture Design](../../recipes-manager/design/ARCHITECTURE.md)
- [Current UI Account Component](../src/common/components/Account.tsx)
- [Current UI API Functions](../src/api/recipes.ts)
