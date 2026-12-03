import React from 'react';
import Button from '@mui/material/Button';
import { useAuth } from '../context/AuthContext';

/**
 * AuthButton - A button that adapts based on authentication state
 * 
 * This component renders different content based on whether the user is authenticated.
 * Useful for showing Login/Logout buttons or other auth-dependent actions.
 */
interface AuthButtonProps {
  /** Content to show when authenticated */
  authenticatedContent?: React.ReactNode;
  /** Content to show when not authenticated */
  unauthenticatedContent?: React.ReactNode;
  /** Default: Show "Logout" when authenticated, "Login" when not */
  defaultContent?: boolean;
  /** Called when button is clicked */
  onClick?: () => void;
  /** MUI Button props */
  variant?: 'text' | 'outlined' | 'contained';
  color?: 'inherit' | 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
}

export function AuthButton({
  authenticatedContent,
  unauthenticatedContent,
  defaultContent = true,
  onClick,
  variant = 'contained',
  color = 'primary',
  size = 'medium',
  disabled = false,
}: AuthButtonProps) {
  const { isAuthenticated, isKeycloakEnabled, loading, logout } = useAuth();

  // In dev mode (Keycloak disabled), treat as authenticated — but only once
  // the status has loaded; while loading, never show as authenticated
  const showAuthenticated = !loading && (!isKeycloakEnabled() || isAuthenticated());

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (onClick) {
      onClick();
    } else if (showAuthenticated) {
      // Default action: logout
      logout();
    } else {
      // Default action: login
      import('../api/auth').then(({ redirectToLogin }) => redirectToLogin());
    }
    event.preventDefault();
  };

  let content: React.ReactNode;
  if (authenticatedContent || unauthenticatedContent) {
    content = showAuthenticated ? authenticatedContent : unauthenticatedContent;
  } else if (defaultContent) {
    content = showAuthenticated ? 'Logout' : 'Login';
  } else {
    content = null;
  }

  return (
    <Button
      variant={variant}
      color={color}
      size={size}
      onClick={handleClick}
      disabled={disabled}
    >
      {content}
    </Button>
  );
}

export default AuthButton;
