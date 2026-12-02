import { useCallback, useEffect, useState } from 'react';
import { Button, Card, CardContent, Container, Typography } from '@mui/material';
import { getAuthStatus, redirectToLogin } from '../../api/auth';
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
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    fetchAuthStatus();
  }, [fetchAuthStatus]);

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
              {!status?.authenticated && status?.keycloakEnabled ? (
                <Button onClick={() => redirectToLogin()}>Log In</Button>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
