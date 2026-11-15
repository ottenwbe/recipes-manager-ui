import { getAuthStatus, getKeycloakLoginUrl, type AuthStatus } from '../../api/auth';

/**
 * Checks the authentication status of the current user via the backend.
 * The backend handles all authentication logic via Keycloak and stores the
 * tokens as HttpOnly cookies, so the status is verified server-side.
 */
export async function checkAuthStatus(): Promise<AuthStatus> {
    const status = await getAuthStatus();
    return status;
}

/**
 * Determines whether the user may access the application.
 * When the Keycloak authentication is disabled, the backend does not protect
 * the API and the application is accessible without a session.
 */
export function isAuthenticated(status: AuthStatus): boolean {
    // Check the authentication status reported by the backend
    // The backend sets the auth cookies after successful Keycloak authentication
    return status.keycloakEnabled ? status.authenticated : true;
}

export function redirectToLogin(returnTo?: string): void {
    window.location.href = getKeycloakLoginUrl(returnTo);
}

export type { AuthStatus };
