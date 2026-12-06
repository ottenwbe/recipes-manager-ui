/**
 * API Module for Authentication
 *
 * The backend mediates the Keycloak OpenID Connect flow and stores the
 * tokens as HttpOnly cookies. The SPA therefore asks the backend for the
 * authentication status instead of reading the cookies itself.
 */

const API_BASE_URL = '/api/v1';

/**
 * Authentication status of the current session.
 */
export interface AuthStatus {
  keycloakEnabled: boolean;
  authenticated: boolean;
  /** Account ID (UUID) of the authenticated user, if authenticated */
  accountId?: string | null;
}

/**
 * Get the authentication status from the backend.
 * GET /api/v1/auth/status → { keycloakEnabled, authenticated, accountId? }
 */
export async function getAuthStatus(): Promise<AuthStatus> {
  const response = await fetch(`${API_BASE_URL}/auth/status`, {
    method: 'GET',
    credentials: 'include',
  });
  const data = (await response.json().catch(() => null)) as Partial<AuthStatus> | null;
  return {
    keycloakEnabled: Boolean(data?.keycloakEnabled),
    authenticated: Boolean(data?.authenticated),
    accountId: typeof data?.accountId === 'string' ? data.accountId : null,
  };
}

/**
 * Build the Keycloak login URL for the given (optional) return path.
 */
export function getKeycloakLoginUrl(returnTo?: string): string {
  const loginUrl = `${API_BASE_URL}/auth/keycloak/login`;
  return returnTo ? `${loginUrl}?returnTo=${encodeURIComponent(returnTo)}` : loginUrl;
}

/**
 * Redirect the current browser session to the Keycloak login flow.
 */
export function redirectToLogin(returnTo?: string): void {
  window.location.href = getKeycloakLoginUrl(returnTo);
}

/**
 * Build the Keycloak registration URL for the given (optional) return path.
 */
export function getKeycloakRegisterUrl(returnTo?: string): string {
  const registerUrl = `${API_BASE_URL}/auth/keycloak/register`;
  return returnTo ? `${registerUrl}?returnTo=${encodeURIComponent(returnTo)}` : registerUrl;
}

/**
 * Redirect the current browser session to the Keycloak registration flow.
 */
export function redirectToRegister(returnTo?: string): void {
  window.location.href = getKeycloakRegisterUrl(returnTo);
}

/**
 * Delete the authenticated user's account and all their recipes.
 * This is a permanent action that cannot be undone.
 * 
 * DELETE /api/v1/accounts/me
 * Requires authentication.
 * Returns the Keycloak issuer URL for logout redirection.
 * 
 * @returns The Keycloak issuer URL to redirect to for logout
 * @throws Error if the deletion fails
 */
export async function deleteAccount(): Promise<{ logoutUrl?: string }> {
  const response = await fetch(`${API_BASE_URL}/accounts/me`, {
    method: 'DELETE',
    credentials: 'include',
  });
  
  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`Failed to delete account: HTTP ${response.status}: ${errorText}`);
  }
  
  const data = await response.json().catch(() => ({})) as { message?: string; keycloakIssuer?: string };
  return {
    logoutUrl: data.keycloakIssuer ? `${data.keycloakIssuer}/protocol/openid-connect/logout?redirect_uri=${encodeURIComponent('http://localhost:3000')}` : undefined
  };
}
