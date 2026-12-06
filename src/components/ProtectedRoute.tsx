import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute - Only allows authenticated users to access the route.
 *
 * If the user is not authenticated, redirects to the login page.
 * 
 * Usage:
 * ```typescript
 * <Routes>
 *   <Route path="/my-recipes" element={<ProtectedRoute><MyRecipesPage /></ProtectedRoute>} />
 * </Routes>
 * ```
 */
interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // If still loading auth status, show nothing (or a loading spinner)
  if (loading) {
    return null;
  }

  // If not authenticated, redirect to login
  if (!isAuthenticated()) {
    // Preserve the attempted path for redirect after login
    return <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return <>{children}</>;
}

/**
 * PublicRoute - Allows access regardless of authentication.
 * 
 * If the user is authenticated and tries to access login/register pages,
 * redirect them to the home page or specified redirect path.
 * 
 * Usage:
 * ```typescript
 * <Routes>
 *   <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
 * </Routes>
 * ```
 */
interface PublicRouteProps {
  children: React.ReactNode;
  /** If user is already authenticated, redirect to this path */
  redirectIfAuthenticated?: string;
}

export function PublicRoute({ 
  children, 
  redirectIfAuthenticated = '/',
}: PublicRouteProps) {
  const { isAuthenticated, loading } = useAuth();

  // If still loading auth status, show nothing
  if (loading) {
    return null;
  }

  // If authenticated and redirect path is specified, redirect
  if (isAuthenticated()) {
    return <Navigate to={redirectIfAuthenticated} replace />;
  }

  return <>{children}</>;
}
