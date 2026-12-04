import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { redirectToRegister, redirectToLogin } from '../api/auth';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';

/**
 * SignUpPage - Handles user registration via Keycloak
 * 
 * This page:
 * - Shows a sign up button that redirects to Keycloak registration
 * - Shows a login button for existing users
 * - In dev mode (Keycloak disabled), allows bypass (simulates authentication)
 * - Handles post-registration redirect to the original destination
 * - Does NOT show header, menu, or footer (public route)
 */
export function SignUpPage() {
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

  const handleRegister = () => {
    redirectToRegister(returnTo);
  };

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
        Create Account
      </Typography>
      
      <Stack spacing={2} sx={{ width: '300px', alignItems: 'center' }}>
        <Button
          variant="contained"
          size="large"
          onClick={handleRegister}
          disabled={loading}
          fullWidth
        >
          Create Account
        </Button>

        <Divider sx={{ width: '100%', my: 1 }}>OR</Divider>

        <Button
          variant="outlined"
          size="large"
          onClick={handleLogin}
          disabled={loading}
          fullWidth
        >
          Already have an account? Login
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

export default SignUpPage;
