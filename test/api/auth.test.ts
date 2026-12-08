/**
 * Unit tests for the auth API module (src/api/auth.ts)
 *
 * Verifies the /api/v1/auth/status response shape, including the
 * accountId field the backend returns for authenticated users.
 */

import { getAuthStatus } from '../../src/api/auth';

const originalFetch = global.fetch;

function mockFetch(response: Partial<Response>) {
  global.fetch = jest.fn(() => Promise.resolve(response as Response)) as jest.Mock;
}

function jsonResponse(body: unknown, ok = true, status = 200): Partial<Response> {
  return {
    ok,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  global.fetch = originalFetch;
});

describe('getAuthStatus', () => {
  it('parses keycloakEnabled and authenticated', async () => {
    mockFetch(jsonResponse({ keycloakEnabled: true, authenticated: true, accountId: 'acc-uuid-1' }));

    const status = await getAuthStatus();

    expect(status.keycloakEnabled).toBe(true);
    expect(status.authenticated).toBe(true);
    expect(status.accountId).toBe('acc-uuid-1');
    expect(fetch).toHaveBeenCalledWith('/api/v1/auth/status', expect.objectContaining({ credentials: 'include' }));
  });

  it('returns accountId null when not authenticated / absent', async () => {
    mockFetch(jsonResponse({ keycloakEnabled: true, authenticated: false }));

    const status = await getAuthStatus();

    expect(status.authenticated).toBe(false);
    expect(status.accountId).toBeNull();
  });

  it('handles null response body gracefully (fail closed)', async () => {
    mockFetch(jsonResponse(null));

    const status = await getAuthStatus();

    expect(status.keycloakEnabled).toBe(false);
    expect(status.authenticated).toBe(false);
    expect(status.accountId).toBeNull();
  });
});
