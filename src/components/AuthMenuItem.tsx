import React from 'react';
import MenuItem from '@mui/material/MenuItem';
import { useAuth } from '../context/AuthContext';

/**
 * AuthMenuItem - A menu item that adapts based on authentication state
 * 
 * This component renders different content based on whether the user is authenticated.
 * Useful for navigation menus that show different options based on auth state.
 */
interface AuthMenuItemProps {
  /** Content to show when authenticated */
  authenticatedContent?: React.ReactNode;
  /** Content to show when not authenticated */
  unauthenticatedContent?: React.ReactNode;
  /** Called when menu item is clicked */
  onClick?: () => void;
  /** If provided, override the default behavior */
  disabled?: boolean;
}

export function AuthMenuItem({
  authenticatedContent,
  unauthenticatedContent,
  onClick,
  disabled = false,
}: AuthMenuItemProps) {
  const { isAuthenticated, isKeycloakEnabled, loading, logout } = useAuth();

  // In dev mode (Keycloak disabled), treat as authenticated — but only once
  // the status has loaded; while loading, never show as authenticated
  const showAuthenticated = !loading && (!isKeycloakEnabled() || isAuthenticated());

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (showAuthenticated) {
      // Default action: logout
      logout();
    } else {
      // Default action: login
      import('../api/auth').then(({ redirectToLogin }) => redirectToLogin());
    }
  };

  const content = showAuthenticated ? authenticatedContent : unauthenticatedContent;

  return (
    <MenuItem onClick={handleClick} disabled={disabled}>
      {content}
    </MenuItem>
  );
}

export default AuthMenuItem;
