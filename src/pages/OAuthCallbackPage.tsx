import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, Typography, CircularProgress, Alert } from '@mui/material';

/**
 * OAuthCallbackPage - Handles OAuth callback after source connection
 * 
 * This page is the redirect target after completing OAuth flow with a source provider.
 * The backend handles the OAuth token exchange and stores the credentials.
 * 
 * The page extracts any error or success parameters from the URL and displays
 * appropriate feedback before redirecting.
 */
export function OAuthCallbackPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  useEffect(() => {
    // Parse OAuth response parameters
    const errorParam = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');
    const code = searchParams.get('code');

    // If there's an error parameter, display it
    if (errorParam) {
      const message = errorDescription || errorParam;
      setError(`OAuth error: ${message}`);
      setLoading(false);
      return;
    }

    // If we have a code, the OAuth flow completed successfully
    // The backend should have exchanged it for tokens
    if (code) {
      // Success! Redirect to account sources page
      setSuccess(true);
      setLoading(false);
      
      // Auto-redirect after a short delay
      const timer = setTimeout(() => {
        navigate('/account/sources', { replace: true });
      }, 2000);
      
      return () => clearTimeout(timer);
    }

    // No clear success or error - check if this is a fragment-based response
    // (common with implicit flow)
    const hash = window.location.hash;
    if (hash.includes('access_token') || hash.includes('id_token')) {
      setSuccess(true);
      setLoading(false);
      
      const timer = setTimeout(() => {
        navigate('/account/sources', { replace: true });
      }, 2000);
      
      return () => clearTimeout(timer);
    }

    // Default: redirect to account sources
    setLoading(false);
    navigate('/account/sources', { replace: true });
  }, [navigate, searchParams]);

  if (loading) {
    return (
      <Box
        sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 2 }}
      >
        <CircularProgress />
        <Typography variant="body1" sx={{ mt: 2 }}>
          Completing authentication...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ padding: 2 }}>
        <Alert severity="error">
          {error}
        </Alert>
        <Typography variant="body2" sx={{ mt: 2 }}>
          <a href="/account/sources">Return to Sources</a>
        </Typography>
      </Box>
    );
  }

  if (success) {
    return (
      <Box
        sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 2 }}
      >
        <Typography variant="h5" color="success.main" gutterBottom>
          Source connected successfully!
        </Typography>
        <Typography variant="body1">
          Redirecting to your sources...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ padding: 2 }}>
      <Alert severity="info">
        Authentication completed. Redirecting...
      </Alert>
    </Box>
  );
}

export default OAuthCallbackPage;
