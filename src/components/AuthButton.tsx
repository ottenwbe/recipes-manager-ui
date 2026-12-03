import React from 'react';
import Button from '@mui/material/Button';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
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
  variant = 'outlined',
  color = 'primary',
  size = 'small',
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
  let icon: React.ReactNode = null;
  if (authenticatedContent || unauthenticatedContent) {
    content = showAuthenticated ? authenticatedContent : unauthenticatedContent;
  } else if (defaultContent) {
    if (showAuthenticated) {
      content = 'Sign out';
      icon = <LogoutIcon fontSize="small" />;
    } else {
      content = 'Sign in';
      icon = <LoginIcon fontSize="small" />;
    }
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
      startIcon={icon ?? undefined}
      sx={{
        textTransform: 'none',
        fontWeight: 600,
        borderRadius: 2,
        px: 1.5,
      }}
    >
      {content}
    </Button>
  );
}

export default AuthButton;
