/**
 * Unit tests for the API module (src/api/auth.ts)
 */

import { getAuthStatus, getKeycloakLoginUrl } from '../../src/api/auth';

// ============================================================================
// Test Setup
// ============================================================================

const originalFetch = global.fetch;

function mockFetch(response: Partial<Response> | ((url: string, init?: RequestInit) => Partial<Response>)) {
  global.fetch = jest.fn((url: string | URL | Request, init?: RequestInit) => {
    const urlStr = typeof url === 'string' ? url : url.toString();
    const res = typeof response === 'function' ? response(urlStr, init) : response;
    return Promise.resolve(res as Response);
  }) as jest.Mock;
}

function jsonResponse(body: unknown, ok = true, status = 200): Partial<Response> {
  return {
    ok,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
    blob: () => Promise.resolve(new Blob([JSON.stringify(body)])),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  global.fetch = originalFetch;
});

// ============================================================================
// getAuthStatus
// ============================================================================

describe('getAuthStatus', () => {
  it('returns the auth status of the session', async () => {
    mockFetch(jsonResponse({ keycloakEnabled: true, authenticated: false }));

    const status = await getAuthStatus();

    expect(status.keycloakEnabled).toBe(true);
    expect(status.authenticated).toBe(false);
    expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/status', expect.objectContaining({ credentials: 'include' }));
  });

  it('returns not authenticated when no valid session exists', async () => {
    mockFetch(jsonResponse({ keycloakEnabled: true, authenticated: false }));

    const status = await getAuthStatus();

    expect(status.authenticated).toBe(false);
  });
});

// ============================================================================
// getKeycloakLoginUrl / redirectToLogin
// ============================================================================

describe('getKeycloakLoginUrl', () => {
  it('returns the login url without returnTo by default', () => {
    expect(getKeycloakLoginUrl()).toBe('/api/v1/auth/keycloak/login');
  });

  it('appends the encoded returnTo path', () => {
    expect(getKeycloakLoginUrl('/recipes')).toBe('/api/v1/auth/keycloak/login?returnTo=%2Frecipes');
  });
});
