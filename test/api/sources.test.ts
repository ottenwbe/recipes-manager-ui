/**
 * Unit tests for the API module (src/api/sources.ts)
 *
 * Tests the account-specific source API functions.
 */

import {
  getAccountSources,
  getAccountSource,
  createAccountSource,
  deleteAccountSource,
  syncAccountSource,
  getSyncStatus,
  connectAccountSource,
  updateAccountSource,
  importFromAccountSource,
  exportToAccountSource,
  getDefaultSourceConfig,
} from '../../src/api/sources';
import type { AccountSource, SourceType, SourceSyncStatus } from '../../src/api/types';

// ============================================================================
// Test Setup
// ============================================================================

const originalFetch = global.fetch;

function mockAuthenticatedFetch(response: Partial<Response> | ((url: string, init?: RequestInit) => Partial<Response>)) {
  global.fetch = jest.fn((url: string | URL | Request, init?: RequestInit) => {
    const urlStr = typeof url === 'string' ? url : url.toString();
    const res = typeof response === 'function' ? response(urlStr, init) : response;
    
    // Mock fetch that includes credentials
    if (init?.credentials === 'include') {
      return Promise.resolve(res as Response);
    }
    return Promise.resolve(res as Response);
  }) as jest.Mock;
}

function jsonResponse(body: unknown, ok = true, status = 200): Partial<Response> {
  return {
    ok,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

function errorResponse(status = 400, message = 'Error'): Partial<Response> {
  return {
    ok: false,
    status,
    json: () => Promise.resolve({ error: message }),
    text: () => Promise.resolve(message),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  global.fetch = originalFetch;
});

// ============================================================================
// Mock Data
// ============================================================================

const mockAccountSource: AccountSource = {
  id: 'source-123',
  name: 'My Google Drive',
  type: 'google-drive',
  accountId: 'acc-456',
  syncStatus: 'synced',
  lastSyncedAt: '2024-01-15T10:30:00Z',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-15T10:30:00Z',
  config: { enabled: true, autoSync: false, syncInterval: 86400 },
  needsReauth: false,
};

const mockAccountSourcesList = {
  sources: [mockAccountSource, {
    ...mockAccountSource,
    id: 'source-789',
    name: 'My Dropbox',
    type: 'dropbox',
  }],
};

// ============================================================================
// Tests
// ============================================================================

describe('getAccountSources', () => {
  it('should fetch all account sources', async () => {
    mockAuthenticatedFetch(jsonResponse(mockAccountSourcesList));
    
    const sources = await getAccountSources();
    
    expect(sources).toHaveLength(2);
    expect(sources[0].id).toBe('source-123');
    expect(sources[1].type).toBe('dropbox');
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources', expect.any(Object));
  });

  it('should throw error on 401 (unauthorized)', async () => {
    mockAuthenticatedFetch(errorResponse(401, 'Unauthorized'));
    
    await expect(getAccountSources()).rejects.toThrow('Authentication required');
  });

  it('should return empty array on empty response', async () => {
    mockAuthenticatedFetch(jsonResponse({ sources: [] }));
    
    const sources = await getAccountSources();
    
    expect(sources).toEqual([]);
  });

  it('should return empty array when response body is null', async () => {
    mockAuthenticatedFetch(jsonResponse(null));

    const sources = await getAccountSources();

    expect(sources).toEqual([]);
  });
});

describe('getAccountSource', () => {
  it('should fetch a single account source by ID', async () => {
    mockAuthenticatedFetch(jsonResponse({ source: mockAccountSource }));
    
    const source = await getAccountSource('source-123');
    
    expect(source.id).toBe('source-123');
    expect(source.name).toBe('My Google Drive');
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources/source-123', expect.any(Object));
  });

  it('should throw error on 404 (not found)', async () => {
    mockAuthenticatedFetch(errorResponse(404, 'Not found'));
    
    await expect(getAccountSource('nonexistent')).rejects.toThrow('Source with ID nonexistent not found');
  });

  it('should throw error on 401 (unauthorized)', async () => {
    mockAuthenticatedFetch(errorResponse(401, 'Unauthorized'));
    
    await expect(getAccountSource('source-123')).rejects.toThrow('Authentication required');
  });
});

describe('createAccountSource', () => {
  it('should create a new account source', async () => {
    const request = {
      sourceId: '',
      type: 'google-drive' as SourceType,
      name: 'New Source',
    };
    
    mockAuthenticatedFetch(jsonResponse({ source: { ...mockAccountSource, name: 'New Source' } }));
    
    const source = await createAccountSource(request);
    
    expect(source.name).toBe('New Source');
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }));
  });

  it('should throw error on 401 (unauthorized)', async () => {
    mockAuthenticatedFetch(errorResponse(401, 'Unauthorized'));
    
    await expect(createAccountSource({ sourceId: '', type: 'google-drive', name: 'Test' }))
      .rejects.toThrow('Authentication required');
  });
});

describe('deleteAccountSource', () => {
  it('should delete an account source', async () => {
    mockAuthenticatedFetch(jsonResponse({}, true, 200));
    
    await deleteAccountSource('source-123');
    
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources/source-123', expect.objectContaining({
      method: 'DELETE',
    }));
  });

  it('should throw error on 401 (unauthorized)', async () => {
    mockAuthenticatedFetch(errorResponse(401, 'Unauthorized'));
    
    await expect(deleteAccountSource('source-123')).rejects.toThrow('Authentication required');
  });

  it('should throw error on 404 (not found)', async () => {
    mockAuthenticatedFetch(errorResponse(404, 'Not found'));
    
    await expect(deleteAccountSource('nonexistent')).rejects.toThrow('Failed to delete source: HTTP 404: Not found');
  });
});

describe('syncAccountSource', () => {
  it('should trigger sync for an account source', async () => {
    mockAuthenticatedFetch(jsonResponse({ status: 'syncing' as SourceSyncStatus }));
    
    const status = await syncAccountSource('source-123');
    
    expect(status).toBe('syncing');
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources/source-123/sync', expect.objectContaining({
      method: 'POST',
    }));
  });

  it('should throw error on 401 (unauthorized)', async () => {
    mockAuthenticatedFetch(errorResponse(401, 'Unauthorized'));
    
    await expect(syncAccountSource('source-123')).rejects.toThrow('Authentication required');
  });
});

describe('getSyncStatus', () => {
  it('should get sync status for an account source', async () => {
    mockAuthenticatedFetch(jsonResponse({
      status: 'synced' as SourceSyncStatus,
      lastSyncedAt: '2024-01-15T10:30:00Z',
    }));
    
    const status = await getSyncStatus('source-123');
    
    expect(status.status).toBe('synced');
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources/source-123/sync', expect.any(Object));
  });
});

describe('connectAccountSource', () => {
  it('should initiate OAuth connection for an account source', async () => {
    mockAuthenticatedFetch(jsonResponse({ oAuthURL: 'https://oauth.example.com/auth?state=abc' }));
    
    const oauthUrl = await connectAccountSource('source-123', 'https://app.example.com/callback');
    
    expect(oauthUrl).toBe('https://oauth.example.com/auth?state=abc');
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources/source-123/connect', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }));
  });

  it('should throw error on 401 (unauthorized)', async () => {
    mockAuthenticatedFetch(errorResponse(401, 'Unauthorized'));
    
    await expect(connectAccountSource('source-123', 'https://callback'))
      .rejects.toThrow('Authentication required');
  });
});

describe('updateAccountSource', () => {
  it('should update an existing account source', async () => {
    mockAuthenticatedFetch(jsonResponse({ source: { ...mockAccountSource, name: 'Updated Source' } }));
    
    const source = await updateAccountSource('source-123', { name: 'Updated Source' });
    
    expect(source.name).toBe('Updated Source');
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources/source-123', expect.objectContaining({
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
    }));
  });
});

describe('importFromAccountSource', () => {
  it('should import recipes from an account source', async () => {
    mockAuthenticatedFetch(jsonResponse({ importedCount: 5, message: 'Imported 5 recipes' }));
    
    const result = await importFromAccountSource('source-123', { force: true });
    
    expect(result.importedCount).toBe(5);
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources/source-123/import', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }));
  });
});

describe('exportToAccountSource', () => {
  it('should export recipes to an account source', async () => {
    mockAuthenticatedFetch(jsonResponse({ exportedCount: 3, message: 'Exported 3 recipes' }));
    
    const result = await exportToAccountSource('source-123', ['recipe-1', 'recipe-2', 'recipe-3']);
    
    expect(result.exportedCount).toBe(3);
    expect(fetch).toHaveBeenCalledWith('/api/v1/accounts/me/sources/source-123/export', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }));
  });
});

describe('getDefaultSourceConfig', () => {
  it('should return Google Drive config', () => {
    const config = getDefaultSourceConfig('google-drive');
    expect(config.enabled).toBe(true);
    expect(config.autoSync).toBe(false);
    expect(config.syncInterval).toBe(86400);
  });

  it('should return Dropbox config', () => {
    const config = getDefaultSourceConfig('dropbox');
    expect(config.enabled).toBe(true);
    expect(config.autoSync).toBe(false);
    expect(config.syncInterval).toBe(86400);
  });

  it('should return Local config', () => {
    const config = getDefaultSourceConfig('local');
    expect(config.enabled).toBe(true);
    expect(config.autoSync).toBe(false);
    expect(config.syncInterval).toBeUndefined();
  });
});
