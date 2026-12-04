import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, Container, Typography, Link as MuiLink, Chip, Box } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { getAuthStatus, redirectToLogin, deleteAccount } from '../../api/auth';
import { getMyRecipes, getRecipeCount } from '../../api/recipes';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import type { AuthStatus } from '../../api/auth';

/**
 * Account information view.
 *
 * Displays the account / authentication information of the current
 * session as reported by the backend auth status endpoint. When the
 * Keycloak authentication is enabled but the user is not authenticated,
 * a login action is offered.
 */
export function Account() {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [totalRecipeCount, setTotalRecipeCount] = useState<number | null>(null);
  const [myRecipeCount, setMyRecipeCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [recipeLoading, setRecipeLoading] = useState(false);

  const fetchAuthStatus = useCallback(async () => {
    try {
      const authStatus = await getAuthStatus();
      setStatus(authStatus);
    } catch (error) {
      console.error('Failed to fetch auth status:', error);
      setStatus({ keycloakEnabled: false, authenticated: false });
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRecipeCounts = useCallback(async () => {
    if (!status?.authenticated) return;
    
    try {
      setRecipeLoading(true);
      // Get total recipe count
      const totalCount = await getRecipeCount();
      setTotalRecipeCount(totalCount);
      
      // Get my recipes count (backend returns full recipe objects)
      const myRecipes = await getMyRecipes();
      setMyRecipeCount(myRecipes.length);
    } catch (error) {
      console.error('Failed to fetch recipe counts:', error);
    } finally {
      setRecipeLoading(false);
    }
  }, [status?.authenticated]);

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

  useEffect(() => {
    if (status?.authenticated) {
      fetchRecipeCounts();
    }
  }, [status?.authenticated, fetchRecipeCounts]);

  // Delete account state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const navigate = useNavigate();

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    setDeleteError('');
    
    try {
      const result = await deleteAccount();
      // Redirect to Keycloak logout to clear the Keycloak session
      // This prevents automatic re-login when redirecting back
      if (result.logoutUrl) {
        window.location.href = result.logoutUrl;
      } else {
        // Fallback: redirect to login
        navigate('/login');
      }
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Failed to delete account');
      setDeleteLoading(false);
    }
  };

  const handleOpenDeleteDialog = () => {
    setDeleteDialogOpen(true);
    setDeleteError('');
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeleteLoading(false);
    setDeleteError('');
  };

  return (
    <Container maxWidth="sm" sx={{ paddingTop: '2rem' }}>
      <DeleteAccountDialog
        open={deleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteAccount}
        loading={deleteLoading}
        error={deleteError}
      />
      <Card>
        <CardContent>
          <Typography variant="h5" gutterBottom>
            Account
          </Typography>
          {loading ? (
            <Typography>Loading account information...</Typography>
          ) : (
            <>
              <Typography>
                Keycloak authentication: {status?.keycloakEnabled ? 'Enabled' : 'Disabled'}
              </Typography>
              <Typography>
                Account status: {status?.authenticated ? 'Authenticated' : 'Not authenticated'}
              </Typography>
              
              {status?.authenticated && (
                <Box sx={{ mt: 2 }}>
                  {status?.accountId && (
                    <Chip label={`Your AccID: ${status.accountId}`} color="secondary" variant="outlined" sx={{ mb: 2, display: 'block' }} />
                  )}
                  <Typography variant="subtitle1" gutterBottom>
                    Recipe Statistics
                  </Typography>
                  {recipeLoading ? (
                    <Typography>Loading recipe counts...</Typography>
                  ) : (
                    <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                      {totalRecipeCount !== null && (
                        <Chip label={`Total Recipes: ${totalRecipeCount}`} variant="outlined" />
                      )}
                      {myRecipeCount !== null && (
                        <Chip label={`My Recipes: ${myRecipeCount}`} color="primary" variant="outlined" />
                      )}
                    </Box>
                  )}
                </Box>
              )}
              
              {!status?.authenticated && status?.keycloakEnabled ? (
                <Button onClick={() => redirectToLogin()} sx={{ mt: 2 }}>Log In</Button>
              ) : null}
              
              {status?.authenticated && (
                <>
                  <Typography variant="body2" sx={{ mt: 2 }}>
                    <MuiLink component={RouterLink} to="/account/sources" underline="hover">
                      Manage your connected recipe sources
                    </MuiLink>
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    <MuiLink component={RouterLink} to="/my-recipes" underline="hover">
                      View your recipes
                    </MuiLink>
                  </Typography>
                  {/* Delete Account Section */}
                  <Box sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                    <Button
                      variant="outlined"
                      color="error"
                      onClick={handleOpenDeleteDialog}
                      fullWidth
                    >
                      Delete Account
                    </Button>
                  </Box>
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
