import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getAuthStatus } from '../api/auth';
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
   * { keycloakEnabled: boolean, authenticated: boolean, accountId?: string }
   */
  const fetchAuthStatus = useCallback(async () => {
    try {
      const authStatus = await getAuthStatus();
      setStatus(authStatus);

      // userId is the account ID reported by the backend auth status endpoint
      setUserId(authStatus.authenticated ? (authStatus.accountId ?? null) : null);
    } catch (error) {
      console.error('Failed to fetch auth status:', error);
      // Unknown backend state must not be interpreted as authentication disabled.
      setStatus(null);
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
    return status?.keycloakEnabled !== false;
  }, [status]);

  /**
   * Logout by calling the backend logout endpoint and redirecting to login
   */
  const logout = useCallback(async (returnTo?: string) => {
    // Clear any local state
    setUserId(null);
    
    try {
      // Call the backend logout endpoint to clear the token cookies
      await fetch('/api/v1/auth/keycloak/logout', {
        method: 'GET',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Failed to logout:', error);
    }
    
    // Redirect to login page (or specified returnTo)
    const redirectPath = returnTo || '/login';
    window.location.href = redirectPath;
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
 */
export function useRequireAuth(): { authenticated: boolean; loading: boolean } {
  const { isAuthenticated, loading, isKeycloakEnabled } = useAuth();

  // While the status is still loading, never report authenticated
  if (loading) {
    return { authenticated: false, loading: true };
  }

  // In dev mode (Keycloak disabled), consider user authenticated
  if (!isKeycloakEnabled()) {
    return { authenticated: true, loading: false };
  }

  return { authenticated: isAuthenticated(), loading };
}
