# UI Design: Authentication Integration

## Overview

This document outlines the authentication integration design for the Recipes Manager UI, supporting the backend's recipe ownership and account-specific sources features.

### Backend Authentication Model

From the backend design documents:

- **Keycloak Integration**: The backend uses Keycloak for authentication via OpenID Connect
- **Token-Based**: JWT tokens stored as HttpOnly cookies
- **Account Context**: The authenticated account is derived from the token and stored in the request context
- **Public Read Access**: GET requests to recipe endpoints are public (no authentication required)
- **Protected Mutations**: POST, PUT, DELETE on recipes require authentication
- **Dev Mode**: When `keycloak.enabled=false`, authentication is bypassed (all operations use zero `AccID`)

### Current UI State

The current UI has:
- Basic authentication status checking via `api/auth.ts`
- Account page showing auth status
- Login redirect functionality
- No global authentication state management
- No protected route enforcement
- No automatic authentication checks before mutations

---

## Authentication Architecture

### Core Components

```
┌─────────────────────────────────────────────────────────────────┐
│                        App Component                              │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    AuthProvider                              │ │
│  │  ┌─────────────────────────────────────────────────────┐    │ │
│  │  │              AuthContext                              │    │ │
│  │  │  - status: AuthStatus                                │    │ │
│  │  │  - loading: boolean                                   │    │ │
│  │  │  - refresh(): Promise<void>                          │    │ │
│  │  │  - isAuthenticated(): boolean                         │    │ │
│  │  │  - isKeycloakEnabled(): boolean                       │    │ │
│  │  │  - userId?: string                                   │    │ │
│  │  └─────────────────────────────────────────────────────┘    │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                 ProtectedRoute Component                      │ │
│  │  - Wraps routes that require authentication                │ │
│  │  - Redirects to login if not authenticated                  │ │
│  │  - Passes through in dev mode                            │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │              useAuth() Hook                                  │ │
│  │  - Access auth context from any component                  │ │
│  │  - useAuth().isAuthenticated()                              │ │
│  │  - useAuth().isKeycloakEnabled()                            │ │
│  │  - useAuth().userId                                        │ │
│  └─────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## Authentication Context Implementation

### AuthContext

**File**: `src/context/AuthContext.tsx`

```typescript
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getAuthStatus, redirectToLogin } from '../api/auth';
import type { AuthStatus } from '../api/auth';

interface AuthContextType {
  /** Current authentication status from the backend */
  status: AuthStatus | null;
  /** Whether we're still loading the auth status */
  loading: boolean;
  /** Refresh the authentication status */
  refresh: () => Promise<void>;
  /** Check if the user is authenticated */
  isAuthenticated: () => boolean;
  /** Check if Keycloak is enabled in the backend */
  isKeycloakEnabled: () => boolean;
  /** Get the current user's account ID (if authenticated) */
  userId: string | null;
  /** Force logout and redirect */
  logout: (returnTo?: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * AuthProvider - Manages authentication state globally
 * 
 * This provider:
 * - Fetches auth status on mount
 * - Provides auth state to all components via useAuth()
 * - Handles logout by clearing state
 * - Supports periodic status refresh
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  /**
   * Fetch the current authentication status from the backend.
   * 
   * The backend's /api/v1/auth/status endpoint returns:
   * { keycloakEnabled: boolean, authenticated: boolean }
   * 
   * Note: The backend does NOT return user ID in the status endpoint.
   * For now, we'll use a placeholder. In the future, we might need
   * to call a different endpoint or use token claims.
   */
  const fetchAuthStatus = useCallback(async () => {
    try {
      const authStatus = await getAuthStatus();
      setStatus(authStatus);
      
      // TODO: Get user ID from token or separate endpoint
      // For now, we'll just use a placeholder
      // In the future, we can:
      // 1. Call /api/v1/auth/me or similar to get user info
      // 2. Decode the JWT token (if accessible)
      // 3. Store user ID in context from the Account component
      if (authStatus.authenticated) {
        // This is a placeholder - we need to implement user info fetching
        // setUserId(await getCurrentUserId());
      } else {
        setUserId(null);
      }
    } catch (error) {
      console.error('Failed to fetch auth status:', error);
      // In dev mode or if backend is down, assume no auth
      setStatus({ keycloakEnabled: false, authenticated: false });
      setUserId(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    await fetchAuthStatus();
  }, [fetchAuthStatus]);

  const isAuthenticated = useCallback(() => {
    return status?.authenticated === true;
  }, [status]);

  const isKeycloakEnabled = useCallback(() => {
    return status?.keycloakEnabled === true;
  }, [status]);

  /**
   * Logout by redirecting to Keycloak logout
   * 
   * In Keycloak, the logout endpoint is typically:
   * /api/v1/auth/keycloak/logout?returnTo=...
   */
  const logout = useCallback((returnTo?: string) => {
    // Clear any local state
    setUserId(null);
    
    // Redirect to Keycloak logout
    // The backend should handle this at /api/v1/auth/keycloak/logout
    const logoutUrl = `/api/v1/auth/keycloak/logout`;
    const redirectUrl = returnTo ? `${logoutUrl}?returnTo=${encodeURIComponent(returnTo)}` : logoutUrl;
    window.location.href = redirectUrl;
  }, []);

  // Initial load
  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  // Periodic refresh (every 5 minutes)
  useEffect(() => {
    const interval = setInterval(() => {
      if (!loading) {
        fetchAuthStatus();
      }
    }, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [fetchAuthStatus, loading]);

  const contextValue: AuthContextType = {
    status,
    loading,
    refresh,
    isAuthenticated,
    isKeycloakEnabled,
    userId,
    logout,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * useAuth hook - Access authentication context
 * 
 * Usage:
 * ```typescript
 * const { isAuthenticated, isKeycloakEnabled, logout } = useAuth();
 * 
 * if (isAuthenticated()) {
 *   // User is logged in
 * }
 * ```
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * useRequireAuth hook - Require authentication
 * 
 * This hook checks if the user is authenticated and optionally
 * redirects to login if not. Useful for components that require auth.
 * 
 * Usage:
 * ```typescript
 * const { authenticated, loading } = useRequireAuth();
 * 
 * if (loading) return <Loading />;
 * if (!authenticated) return null; // ProtectedRoute will handle redirect
 * 
 * return <ProtectedComponent />;
 * ```
 */
export function useRequireAuth(): { authenticated: boolean; loading: boolean } {
  const { isAuthenticated, loading, isKeycloakEnabled } = useAuth();
  
  // In dev mode (Keycloak disabled), consider user authenticated
  if (!isKeycloakEnabled()) {
    return { authenticated: true, loading: false };
  }
  
  return { authenticated: isAuthenticated(), loading };
}
```

---

## ProtectedRoute Component

**File**: `src/common/components/ProtectedRoute.tsx`

```typescript
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  /** The component/element to render if authenticated */
  children: React.ReactNode;
  /** Whether this route requires authentication */
  requireAuth?: boolean;
  /** Custom redirect path (defaults to /login) */
  redirectTo?: string;
}

/**
 * ProtectedRoute - Wraps routes that require authentication
 * 
 * Features:
 * - Checks if Keycloak is enabled
 * - If Keycloak disabled (dev mode), allows all access
 * - If Keycloak enabled and user authenticated, renders children
 * - If Keycloak enabled and user NOT authenticated, redirects to login
 * - Preserves the returnTo parameter for post-login redirect
 * 
 * Usage:
 * ```typescript
 * <Route path="/add" element={
 *   <ProtectedRoute requireAuth={true}>
 *     <RecipeForm />
 *   </ProtectedRoute>
 * } />
 * ```
 */
export function ProtectedRoute({
  children,
  requireAuth = true,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();
  const location = useLocation();

  // If still loading, show loading indicator
  // This prevents flash of protected content
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <CircularProgress />
      </div>
    );
  }

  // If Keycloak is disabled (dev mode), allow all access
  if (!isKeycloakEnabled()) {
    return <>{children}</>;
  }

  // If authentication is required but user is not authenticated
  if (requireAuth && !isAuthenticated()) {
    // Preserve the current location as returnTo parameter
    const returnTo = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={`${redirectTo}?returnTo=${encodeURIComponent(returnTo)}`} />;
  }

  // If we don't require auth and user is authenticated, still allow access
  // This allows public routes to be accessible to all
  if (!requireAuth) {
    return <>{children}</>;
  }

  // User is authenticated
  return <>{children}</>;
}

/**
 * PublicRoute - Ensures route is accessible to unauthenticated users
 * 
 * This is useful for routes that should redirect authenticated users
 * (e.g., login page should redirect to home if already logged in)
 */
interface PublicRouteProps {
  children: React.ReactNode;
  redirectTo?: string;
}

export function PublicRoute({ children, redirectTo = '/' }: PublicRouteProps) {
  const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <CircularProgress />
      </div>
    );
  }

  // In dev mode, allow access
  if (!isKeycloakEnabled()) {
    return <>{children}</>;
  }

  // If user is authenticated, redirect to home
  if (isAuthenticated()) {
    // Preserve any returnTo parameter if present
    const searchParams = new URLSearchParams(location.search);
    const returnTo = searchParams.get('returnTo');
    return <Navigate to={returnTo || redirectTo} />;
  }

  return <>{children}</>;
}
```

---

## API Client Updates

All API functions that perform mutations (POST, PUT, DELETE) need to include credentials.

### Credentials Strategy

**Standard**: All mutation requests include `credentials: 'include'` to send HttpOnly cookies.

**Read-Only**: GET requests may or may not include credentials depending on whether they're public or private.

### API Response Error Handling

All API functions should handle 401 and 403 errors consistently:

```typescript
/**
 * Handle API errors with consistent messages for auth failures
 */
export function handleApiError(error: unknown): never {
  if (error instanceof Error) {
    // Check for auth-specific errors
    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
      throw new Error('Authentication required. Please log in.');
    }
    if (error.message.includes('403') || error.message.includes('Forbidden')) {
      throw new Error('You do not have permission to perform this action.');
    }
    
    console.error('API Error:', error.message);
    throw new Error(`API request failed: ${error.message}`);
  }
  console.error('API Error:', error);
  throw new Error('API request failed with unknown error');
}

/**
 * Enhanced fetch wrapper that includes credentials for mutations
 */
async function authenticatedFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
  requireAuth: boolean = true
): Promise<Response> {
  const options: RequestInit = {
    ...init,
    // Always include credentials for authenticated requests
    credentials: requireAuth ? 'include' : 'same-origin',
  };
  
  const response = await fetch(input, options);
  
  // Handle 401/403 errors
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Authentication required. Please log in.');
    }
    if (response.status === 403) {
      throw new Error('Access denied. You do not have permission to perform this action.');
    }
  }
  
  return response;
}
```

### Updated API Functions

All API files should use the authenticated fetch pattern:

```typescript
// src/api/recipes.ts
import { authenticatedFetch } from './auth';

/**
 * Create a new recipe.
 * POST /api/v1/recipes → Recipe
 * Requires authentication
 */
export async function createRecipe(recipe: Recipe): Promise<ApiRecipe> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/recipes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(recipe),
    });

    return await checkResponse<ApiRecipe>(response, validateRecipe);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get all recipes (public access)
 * GET /api/v1/recipes → { recipes: string[] }
 * Does NOT require authentication
 */
export async function getAllRecipes(): Promise<string[]> {
  // Public GET request - no credentials needed
  const response = await fetch(`${API_BASE_URL}/recipes`);
  const data = await checkResponse<RecipesResponse>(response, validateRecipesResponse);
  return data.recipes;
}

/**
 * Get my recipes (requires authentication)
 * GET /api/v1/recipes/me → ApiRecipe[]
 */
export async function getMyRecipes(): Promise<ApiRecipe[]> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/recipes/me`, {
      method: 'GET',
    });
    
    return await response.json() as ApiRecipe[];
  } catch (error) {
    return handleApiError(error);
  }
}
```

---

## Login Page Implementation

### Login Page Component

**File**: `src/pages/LoginPage.tsx`

```typescript
import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Button, 
  Container, 
  Typography, 
  Card, 
  CardContent,
  CircularProgress,
  Box 
} from '@mui/material';
import { redirectToLogin, getKeycloakLoginUrl } from '../api/auth';
import { useAuth } from '../context/AuthContext';

/**
 * LoginPage - Handles user authentication
 * 
 * Features:
 * - Shows login button that redirects to Keycloak
 * - Handles returnTo parameter for post-login redirect
 * - Shows loading state while checking auth status
 * - Redirects if already authenticated
 */
export function LoginPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();

  // Get returnTo parameter
  const returnTo = searchParams.get('returnTo') || '/recipes';

  // If Keycloak is disabled, redirect immediately
  // This shouldn't happen in production, but handle it gracefully
  useEffect(() => {
    if (!isKeycloakEnabled() && !loading) {
      // In dev mode, just redirect to the returnTo
      navigate(decodeURIComponent(returnTo));
    }
  }, [isKeycloakEnabled, loading, returnTo, navigate]);

  // If already authenticated, redirect to returnTo
  useEffect(() => {
    if (isAuthenticated() && !loading) {
      navigate(decodeURIComponent(returnTo));
    }
  }, [isAuthenticated, loading, returnTo, navigate]);

  // Handle Keycloak login redirect
  const handleLogin = () => {
    const loginUrl = getKeycloakLoginUrl(decodeURIComponent(returnTo));
    window.location.href = loginUrl;
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ paddingTop: '4rem' }}>
      <Card>
        <CardContent sx={{ textAlign: 'center', padding: '2rem' }}>
          <Typography variant="h4" gutterBottom>
            Welcome to Recipes Manager
          </Typography>
          
          <Typography variant="body1" paragraph>
            Please log in to create, edit, and manage your recipes.
          </Typography>
          
          <Box sx={{ textAlign: 'center', mt: 4 }}>
            <Button
              variant="contained"
              size="large"
              onClick={handleLogin}
            >
              Log In with Keycloak
            </Button>
          </Box>
          
          {isKeycloakEnabled() && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              New here? Contact your administrator for an account.
            </Typography>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
```

### Update Routes

**File**: `src/common/components/App.tsx`

```typescript
import { LoginPage } from '../pages/LoginPage';
import { ProtectedRoute, PublicRoute } from './ProtectedRoute';

function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <ErrorNotificationProvider>
          <AppShell>
            <Routes>
              <Route path="/" element={<Navigate to="/recipes" />} />
              
              {/* Public routes (no auth required) */}
              <Route path="/recipes" element={<Recipes />} />
              <Route path="/recipes/:recipe" element={<Recipes />} />
              <Route path="/rand" element={<RandomRecipe />} />
              <Route path="/news" element={<Home />} />
              
              {/* Login route - redirect if already authenticated */}
              <Route path="/login" element={
                <PublicRoute>
                  <LoginPage />
                </PublicRoute>
              } />
              
              {/* OAuth callback */}
              <Route path="/oauth-callback" element={<OAuthCallback />} />
              
              {/* Protected routes (require auth) */}
              <Route path="/add" element={
                <ProtectedRoute requireAuth={true}>
                  <RecipeForm />
                </ProtectedRoute>
              } />
              <Route path="/sources" element={
                <ProtectedRoute requireAuth={true}>
                  <AccountSources />
                </ProtectedRoute>
              } />
              <Route path="/account" element={
                <ProtectedRoute requireAuth={true}>
                  <Account />
                </ProtectedRoute>
              } />
              
              {/* Infrastructure */}
              <Route path="/health" element={<div style={{ textAlign: 'center' }}>I am Up</div>} />
              
              {/* 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AppShell>
        </ErrorNotificationProvider>
      </AuthProvider>
    </HashRouter>
  );
}
```

---

## Account Page Enhancements

**File**: `src/common/components/Account.tsx`

```typescript
import { useCallback, useEffect, useState } from 'react';
import { 
  Button, 
  Card, 
  CardContent, 
  Container, 
  Typography,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Chip 
} from '@mui/material';
import {
  Login as LoginIcon,
  Logout as LogoutIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  CalendarToday as CalendarTodayIcon,
} from '@mui/icons-material';
import { getAuthStatus, redirectToLogin } from '../../api/auth';
import { useAuth } from '../context/AuthContext';
import { getMyRecipes } from '../../api/recipes';
import { getAccountSources } from '../../api/sources';
import type { AccountSource } from '../../api/types';

/**
 * Account page - Shows user information and account settings
 * 
 * Displays:
 * - Authentication status
 * - User information (when available)
 * - Recipe count
 * - Connected sources
 * - Login/Logout buttons
 */
export function Account() {
  const { 
    status, 
    loading: authLoading, 
    isAuthenticated, 
    isKeycloakEnabled,
    logout,
    refresh: refreshAuth
  } = useAuth();
  const [recipeCount, setRecipeCount] = useState<number | null>(null);
  const [sources, setSources] = useState<AccountSource[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUserData = useCallback(async () => {
    if (!isAuthenticated()) {
      setRecipeCount(null);
      setSources([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Fetch user's recipes
      const recipes = await getMyRecipes();
      setRecipeCount(recipes.length);
      
      // Fetch user's connected sources
      const userSources = await getAccountSources();
      setSources(userSources);
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData, isAuthenticated]);

  // Refresh data when auth status changes
  useEffect(() => {
    if (!authLoading && isAuthenticated()) {
      fetchUserData();
    }
  }, [authLoading, isAuthenticated, fetchUserData]);

  if (authLoading) {
    return <Container maxWidth="sm" sx={{ paddingTop: '2rem' }}>Loading...</Container>;
  }

  return (
    <Container maxWidth="md" sx={{ paddingTop: '2rem' }}>
      <Card>
        <CardContent>
          {/* Authentication Status */}
          <Typography variant="h5" gutterBottom>
            Account Settings
          </Typography>
          
          <Divider sx={{ my: 2 }} />
          
          <Typography variant="h6" gutterBottom>
            Authentication
          </Typography>
          
          <List dense>
            <ListItem>
              <ListItemIcon>
                {isKeycloakEnabled() ? <LoginIcon /> : <PersonIcon />}
              </ListItemIcon>
              <ListItemText
                primary="Authentication Provider"
                secondary={isKeycloakEnabled() ? 'Keycloak' : 'Development Mode'}
              />
            </ListItem>
            
            <ListItem>
              <ListItemIcon>
                {isAuthenticated() ? (
                  <Chip label="Connected" color="success" size="small" />
                ) : (
                  <Chip label="Not Connected" color="default" size="small" />
                )}
              </ListItemIcon>
              <ListItemText
                primary="Status"
                secondary={isAuthenticated() ? 'Logged in' : 'Logged out'}
              />
            </ListItem>
          </List>

          {/* User Actions */}
          <Box sx={{ display: 'flex', gap: 2, my: 2 }}>
            {!isAuthenticated() && isKeycloakEnabled() && (
              <Button
                variant="contained"
                startIcon={<LoginIcon />}
                onClick={() => redirectToLogin('/account')}
              >
                Log In
              </Button>
            )}
            
            {isAuthenticated() && (
              <Button
                variant="outlined"
                startIcon={<LogoutIcon />}
                onClick={() => logout('/')}
                color="error"
              >
                Log Out
              </Button>
            )}
          </Box>

          {/* User's Recipes */}
          {isAuthenticated() && (
            <>
              <Divider sx={{ my: 2 }} />
              
              <Typography variant="h6" gutterBottom>
                Your Content
              </Typography>
              
              <List dense>
                <ListItem>
                  <ListItemIcon>
                    <CalendarTodayIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Recipes"
                    secondary={loading ? 'Loading...' : recipeCount !== null ? `${recipeCount} recipe${recipeCount !== 1 ? 's' : ''}` : '0 recipes'}
                  />
                </ListItem>
                
                <ListItem>
                  <ListItemIcon>
                    <PersonIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Connected Sources"
                    secondary={loading ? 'Loading...' : `${sources.length} source${sources.length !== 1 ? 's' : ''}`}
                  />
                </ListItem>
              </List>

              <Box sx={{ display: 'flex', gap: 2, my: 2 }}>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/recipes?view=mine')}
                >
                  View My Recipes
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/sources')}
                >
                  Manage Sources
                </Button>
              </Box>
            </>
          )}

          {/* Connected Sources List */}
          {isAuthenticated() && sources.length > 0 && (
            <>
              <Divider sx={{ my: 2 }} />
              
              <Typography variant="h6" gutterBottom>
                Connected Sources
              </Typography>
              
              <List dense>
                {sources.map((source) => (
                  <ListItem key={source.id}>
                    <ListItemIcon>
                      <Chip 
                        label={source.type}
                        size="small" 
                        variant="outlined"
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={source.name}
                      secondary={`Status: ${source.syncStatus}`}
                    />
                  </ListItem>
                ))}
              </List>
            </>
          )}

          {/* Dev Mode Notice */}
          {!isKeycloakEnabled() && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography variant="body2" color="text.secondary" paragraph>
                <strong>Development Mode:</strong> Authentication is disabled. All operations 
                use a development account. Enable Keycloak in production for proper authentication.
              </Typography>
            </>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
```

---

## Auth-aware Components

### Auth-aware Button Component

**File**: `src/common/components/AuthButton.tsx`

```typescript
import React from 'react';
import { Button, ButtonProps } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { redirectToLogin } from '../../api/auth';

interface AuthButtonProps extends ButtonProps {
  /** Require authentication to show/enable the button */
  requireAuth?: boolean;
  /** Action to perform when clicked (if authenticated) */
  onAuthAction?: () => void;
  /** Where to redirect to after login */
  returnTo?: string;
  /** Text to show when not authenticated */
  unauthenticatedText?: string;
}

/**
 * AuthButton - A button that adapts based on authentication state
 * 
 * Features:
 * - Shows different text/behavior based on auth state
 * - Automatically redirects to login when clicked if not authenticated
 * - Can be disabled when not authenticated
 * 
 * Usage:
 * ```typescript
 * <AuthButton 
 *   requireAuth={true}
 *   variant="contained"
 *   onAuthAction={handleDelete}
 *   returnTo={window.location.href}
 * >
 *   Delete Recipe
 * </AuthButton>
 * ```
 */
export function AuthButton({
  requireAuth = true,
  onAuthAction,
  returnTo,
  unauthenticatedText = 'Please log in',
  children,
  ...props
}: AuthButtonProps) {
  const { isAuthenticated, isKeycloakEnabled } = useAuth();

  const handleClick: React.MouseEventHandler<HTMLButtonElement> = (event) => {
    if (requireAuth) {
      if (!isKeycloakEnabled()) {
        // In dev mode, allow the action
        onAuthAction?.();
        return;
      }
      
      if (!isAuthenticated()) {
        // Redirect to login
        redirectToLogin(returnTo);
        event.preventDefault();
        event.stopPropagation();
        return;
      }
    }
    
    onAuthAction?.();
  };

  // If authentication is required but not available
  if (requireAuth && isKeycloakEnabled() && !isAuthenticated()) {
    return (
      <Button
        {...props}
        onClick={handleClick}
      >
        {unauthenticatedText}
      </Button>
    );
  }

  return (
    <Button
      {...props}
      onClick={handleClick}
    >
      {children}
    </Button>
  );
}
```

### Auth-aware Menu Item Component

**File**: `src/common/components/AuthMenuItem.tsx`

```typescript
import React from 'react';
import { MenuItem, MenuItemProps, ListItemIcon, ListItemText } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { redirectToLogin } from '../../api/auth';

interface AuthMenuItemProps extends MenuItemProps {
  /** Require authentication to show/enable the menu item */
  requireAuth?: boolean;
  /** Action to perform when clicked (if authenticated) */
  onAuthAction?: () => void;
  /** Icon for the menu item */
  icon?: React.ReactNode;
  /** Text for the menu item */
  text: string;
  /** Where to redirect to after login */
  returnTo?: string;
  /** Text to show when not authenticated */
  unauthenticatedText?: string;
}

/**
 * AuthMenuItem - A menu item that adapts based on authentication state
 */
export function AuthMenuItem({
  requireAuth = true,
  onAuthAction,
  icon,
  text,
  returnTo,
  unauthenticatedText = `Log in to ${text}`,
  ...props
}: AuthMenuItemProps) {
  const { isAuthenticated, isKeycloakEnabled } = useAuth();

  const handleClick: React.MouseEventHandler<HTMLElement> = (event) => {
    if (requireAuth) {
      if (!isKeycloakEnabled()) {
        // In dev mode, allow the action
        onAuthAction?.();
        return;
      }
      
      if (!isAuthenticated()) {
        // Redirect to login
        redirectToLogin(returnTo);
        event.preventDefault();
        event.stopPropagation();
        return;
      }
    }
    
    onAuthAction?.();
  };

  // If authentication is required but not available
  if (requireAuth && isKeycloakEnabled() && !isAuthenticated()) {
    return (
      <MenuItem {...props} onClick={handleClick}>
        <ListItemIcon>{icon}</ListItemIcon>
        <ListItemText>{unauthenticatedText}</ListItemText>
      </MenuItem>
    );
  }

  return (
    <MenuItem {...props} onClick={handleClick}>
      <ListItemIcon>{icon}</ListItemIcon>
      <ListItemText>{text}</ListItemText>
    </MenuItem>
  );
}
```

---

## Auth Status Indicator Component

**File**: `src/common/components/AuthStatusIndicator.tsx`

```typescript
import React from 'react';
import { 
  Tooltip, 
  Chip, 
  ChipProps,
  CircularProgress 
} from '@mui/material';
import { 
  Person as PersonIcon, 
  Login as LoginIcon,
  CheckCircle as CheckCircleIcon 
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { redirectToLogin } from '../../api/auth';

interface AuthStatusIndicatorProps extends ChipProps {
  /** Where to redirect to after login */
  returnTo?: string;
}

/**
 * AuthStatusIndicator - Shows current authentication status
 * 
 * Features:
 * - Shows chip with login status
 * - Clickable to login/logout
 * - Tooltip with more details
 * 
 * Usage:
 * ```typescript
 * <AuthStatusIndicator 
 *   returnTo={window.location.href}
 *   sx={{ position: 'fixed', bottom: 16, right: 16 }}
 * />
 * ```
 */
export function AuthStatusIndicator({
  returnTo,
  ...props
}: AuthStatusIndicatorProps) {
  const { isAuthenticated, isKeycloakEnabled, loading, logout } = useAuth();

  if (loading) {
    return (
      <Chip
        icon={<CircularProgress size={20} />}
        label="Loading..."
        size="small"
        {...props}
      />
    );
  }

  if (!isKeycloakEnabled()) {
    return (
      <Tooltip title="Development mode - authentication disabled">
        <Chip
          icon={<PersonIcon />}
          label="Dev Mode"
          color="default"
          size="small"
          {...props}
        />
      </Tooltip>
    );
  }

  if (isAuthenticated()) {
    return (
      <Tooltip title="Click to log out">
        <Chip
          icon={<CheckCircleIcon />}
          label="Logged In"
          color="success"
          size="small"
          onClick={() => logout(returnTo)}
          clickable
          {...props}
        />
      </Tooltip>
    );
  }

  return (
    <Tooltip title="Click to log in">
      <Chip
        icon={<LoginIcon />}
        label="Log In"
        color="default"
        size="small"
        onClick={() => redirectToLogin(returnTo)}
        clickable
        {...props}
      />
    </Tooltip>
  );
}
```

---

## Session Management

### Session Timeout Handling

The backend's Keycloak configuration determines session timeout. The UI should handle expired sessions gracefully.

**Approach**:

1. **Intercept 401 errors globally** - Catch authentication errors from all API calls
2. **Show user-friendly messages** - Don't show technical error details
3. **Prompt for re-authentication** - Provide a way to log in again

### Global Error Boundary

**File**: `src/common/components/ApiErrorBoundary.tsx`

```typescript
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import { redirectToLogin } from '../../api/auth';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * ApiErrorBoundary - Catches API errors and provides user-friendly messages
 * 
 * This component:
 * - Catches errors from child components
 * - Detects authentication errors
 * - Provides a way to retry or login
 */
export class ApiErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('API Error caught:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleLogin = () => {
    redirectToLogin(window.location.href);
  };

  isAuthError = (error: Error | null): boolean => {
    if (!error) return false;
    return (
      error.message.includes('401') ||
      error.message.includes('403') ||
      error.message.includes('Authentication') ||
      error.message.includes('Unauthorized') ||
      error.message.includes('Forbidden')
    );
  };

  render() {
    if (this.state.hasError) {
      const isAuth = this.isAuthError(this.state.error);
      
      return (
        <Dialog open={true} onClose={this.handleRetry}>
          <DialogTitle>Error</DialogTitle>
          <DialogContent>
            <Typography>
              {isAuth 
                ? 'You need to be logged in to perform this action.'
                : 'An error occurred. Please try again.'}
            </Typography>
            {this.state.error && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {this.state.error.message}
              </Typography>
            )}
          </DialogContent>
          <DialogActions>
            {isAuth && (
              <Button onClick={this.handleLogin} color="primary">
                Log In
              </Button>
            )}
            <Button onClick={this.handleRetry} color="primary" autoFocus>
              Try Again
            </Button>
          </DialogActions>
        </Dialog>
      );
    }

    return this.props.children;
  }
}
```

---

## Implementation Plan

### Phase 1: Authentication Foundation (High Priority)
1. Create AuthContext and useAuth hook ✅
2. Create AuthProvider and wrap App ✅
3. Create useRequireAuth hook ✅
4. Update API functions to use authenticatedFetch ✅
5. Add proper error handling for 401/403 ✅

### Phase 2: Protected Routes (High Priority)
1. Create ProtectedRoute component ✅
2. Create PublicRoute component ✅
3. Update route configuration ✅
4. Create LoginPage component ✅
5. Update App.tsx to use protected routes ✅

### Phase 3: Auth-aware UI Components (Medium Priority)
1. Create AuthButton component ✅
2. Create AuthMenuItem component ✅
3. Create AuthStatusIndicator component ✅
4. Create ApiErrorBoundary component ✅
5. Update RecipeCard with auth checks ✅
6. Update RecipeForm with auth checks ✅
7. Update all mutation operations with auth checks ✅

### Phase 4: Account Page Enhancements (Medium Priority)
1. Update Account page to show user info ✅
2. Add recipe count to Account page ✅
3. Add connected sources to Account page ✅
4. Add logout functionality ✅

### Phase 5: Polish & Testing (Low Priority)
1. Test authentication flows
2. Test protected routes
3. Test error scenarios
4. Test dev mode
5. Polish UI/UX
6. Add loading states
7. Add tooltips and help text

---

## Acceptance Criteria

- [ ] Authentication state is available globally via useAuth()
- [ ] Protected routes redirect to login when not authenticated
- [ ] Public routes are accessible without authentication
- [ ] Auth-aware components adapt to authentication state
- [ ] API errors are handled consistently
- [ ] Session timeout is handled gracefully
- [ ] Dev mode (Keycloak disabled) works correctly
- [ ] Login/logout flows work correctly
- [ ] ReturnTo parameter is preserved across auth flows
- [ ] Loading states are shown appropriately
- [ ] Error messages are user-friendly
- [ ] All existing functionality remains intact

---

## Backward Compatibility

### Dev Mode
- When `keycloak.enabled=false`:
  - Authentication is bypassed
  - All operations use zero `AccID` as owner
  - UI shows "Development Mode" indicators
  - Useful for local development

### Public Read Access
- GET requests to recipe endpoints remain public
- Users can browse recipes without logging in
- Only mutations (POST, PUT, DELETE) require authentication

### Existing Code
- Most existing UI code can remain unchanged
- API functions need to be updated to include credentials
- Components need to be wrapped with ProtectedRoute where appropriate

---

## Open Questions

1. **How to get user ID from the backend?**
   - Current: The `/api/v1/auth/status` endpoint doesn't return user ID
   - Options:
     - A: Add `/api/v1/auth/me` endpoint to get user info
     - B: Decode JWT token client-side (if accessible)
     - C: Store user ID in a separate cookie
     - D: Don't need user ID for v1 (only need to know if authenticated)
   - Recommendation: Option D for now, implement Option A later

2. **Should we show a persistent auth status indicator?**
   - Pro: Users always know their auth status
   - Con: Visual clutter
   - Recommendation: Yes, in the app bar

3. **How to handle expired sessions mid-operation?**
   - Pro: Automatic redirect to login
   - Con: Data loss if user was in the middle of something
   - Recommendation: Show error message with option to login and retry

4. **Should we support "remember me" functionality?**
   - This is handled by Keycloak, not the UI
   - The backend determines session lifetime
   - UI just needs to handle the session gracefully

5. **Should we show a login prompt on the homepage for anonymous users?**
   - Pro: Encourages authentication
   - Con: May be intrusive
   - Recommendation: Yes, but make it subtle and dismissible

---

## References

- [Backend Recipe Ownership Design](../../recipes-manager/design/FEATURE_RECIPE_OWNERSHIP.md)
- [Backend Account Sources Design](../../recipes-manager/design/FEATURE_ACCOUNT_SOURCES.md)
- [Backend Architecture Design](../../recipes-manager/design/ARCHITECTURE.md)
- [Keycloak Documentation](https://www.keycloak.org/documentation)
- [OAuth 2.0 Specification](https://oauth.net/2/)
- [React Context API](https://reactjs.org/docs/context.html)
- [React Router v6](https://reactrouter.com/)
- [Material-UI Documentation](https://mui.com/)

---

## Appendix: API Endpoints Reference

| Endpoint | Method | Requires Auth | Description |
|----------|--------|---------------|-------------|
| `/api/v1/auth/status` | GET | No | Get authentication status |
| `/api/v1/auth/keycloak/login` | GET | No | Redirect to Keycloak login |
| `/api/v1/auth/keycloak/logout` | GET | No | Redirect to Keycloak logout |
| `/api/v1/auth/keycloak/callback` | GET | No | Keycloak OAuth callback |

## Appendix: Auth Flow Diagram

```
┌─────────┐     ┌──────────────┐     ┌──────────────┐
│  User   │────▶│   UI         │────▶│   Backend    │
│         │     │  (Click      │     │  (Redirect   │
│         │     │   Login)     │     │   to Keycloak)│
└─────────┘     └──────────────┘     └──────┬───────┘
                                               │
                                        ┌──────▼───────┐
                                        │   Keycloak   │
                                        │  (Login Page)│
                                        └──────┬───────┘
                                               │
                                        ┌──────▼───────┐
                                        │   User       │
                                        │  (Enter      │
                                        │   Credentials)│
                                        └──────┬───────┘
                                               │
                                        ┌──────▼───────┐
                                        │   Keycloak   │
                                        │  (Validate   │
                                        │   & Redirect)│
                                        └──────┬───────┘
                                               │
                                        ┌──────▼───────┐
                                        │   Backend    │
                                        │  (Callback   │
                                        │   Handler)   │
                                        └──────┬───────┘
                                               │
                                        ┌──────▼───────┐
                                        │   Backend    │
                                        │  (Set Cookies,
                                        │   Store Token,
                                        │   Get Account)│
                                        └──────┬───────┘
                                               │
                                        ┌──────▼───────┐
                                        │   UI         │
                                        │  (Redirect   │
                                        │   to ReturnTo)│
                                        └──────────────┘
```
