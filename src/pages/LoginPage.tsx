import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { redirectToLogin } from '../api/auth';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

/**
 * LoginPage - Handles user authentication via Keycloak
 * 
 * This page:
 * - Shows a login button that redirects to Keycloak
 * - In dev mode (Keycloak disabled), allows bypass
 * - Handles post-login redirect to the original destination
 */
export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();
  
  const returnTo = searchParams.get('returnTo') || '/';

  // Check if user is already authenticated and redirect
  useEffect(() => {
    if (!loading && isAuthenticated()) {
      navigate(returnTo, { replace: true });
    }
  }, [loading, isAuthenticated, navigate, returnTo]);

  // In dev mode (Keycloak disabled), treat as authenticated
  useEffect(() => {
    if (!loading && !isKeycloakEnabled()) {
      // Dev mode: simulate authentication
      navigate(returnTo, { replace: true });
    }
  }, [loading, isKeycloakEnabled, navigate, returnTo]);

  const handleLogin = () => {
    redirectToLogin(returnTo);
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 2 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Recipes Manager
      </Typography>
      
      <Typography variant="h5" component="h2" gutterBottom sx={{ mb: 4 }}>
        Please log in
      </Typography>
      
      <Button
        variant="contained"
        size="large"
        onClick={handleLogin}
        disabled={loading}
      >
        Login with Keycloak
      </Button>

      {returnTo !== '/' && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          You will be redirected to: {returnTo}
        </Typography>
      )}
    </Box>
  );
}

export default LoginPage;
