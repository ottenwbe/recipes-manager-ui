import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, Container, Typography, Link as MuiLink, Chip, Box } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { getAuthStatus, redirectToLogin } from '../../api/auth';
import { getMyRecipes, getRecipeCount } from '../../api/recipes';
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

  return (
    <Container maxWidth="sm" sx={{ paddingTop: '2rem' }}>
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
              {status?.authenticated && status?.accountId && (
                <Typography sx={{ mt: 0.5 }}>
                  Your AccID: <code>{status.accountId}</code>
                </Typography>
              )}
              
              {status?.authenticated && (
                <Box sx={{ mt: 2 }}>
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
                      {status?.accountId && (
                        <Chip label={`Your AccID: ${status.accountId}`} color="secondary" variant="outlined" />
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
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
