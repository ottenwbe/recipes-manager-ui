import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { redirectToLogin, redirectToRegister } from '../api/auth';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';

/**
 * LoginPage - Handles user authentication via Keycloak
 * 
 * This page:
 * - Shows login and create account buttons that redirect to Keycloak
 * - In dev mode (Keycloak disabled), allows bypass
 * - Handles post-login redirect to the original destination
 * - Allows users to continuously decide between login and registration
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

  const handleRegister = () => {
    redirectToRegister(returnTo);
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
      
      <Stack spacing={2} sx={{ width: '300px', alignItems: 'center' }}>
        <Button
          variant="contained"
          size="large"
          onClick={handleLogin}
          disabled={loading}
          fullWidth
        >
          Login
        </Button>

        <Divider sx={{ width: '100%', my: 1 }}>OR</Divider>

        <Button
          variant="outlined"
          size="large"
          onClick={handleRegister}
          disabled={loading}
          fullWidth
        >
          Create Account
        </Button>
      </Stack>

      {returnTo !== '/' && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
          You will be redirected to: {returnTo}
        </Typography>
      )}
    </Box>
  );
}

export default LoginPage;
