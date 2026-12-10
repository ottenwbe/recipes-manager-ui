/**
 * API Functions for Recipe Sources
 *
 * Typed wrappers around the Recipe Sources backend API.
 * All sources are now account-specific (per FEATURE_ACCOUNT_SOURCES.md).
 */

import type {
  AccountSource,
  AccountSourceListResponse,
  AccountSourceResponse,
  AccountSourceConnectResponse,
  AccountSourceCreateRequest,
  AccountSourceUpdateRequest,
  SyncStatusResponse,
  SourceType,
  SourceSyncStatus,
  SourceConfig,
  SourceConfigResponse,
} from './types';

const API_BASE_URL = '/api/v1';

export interface SourceConnectResponse {
  oAuthURL: string;
}

export interface SourceImportResponse {
  importedCount: number;
  message?: string;
}

export interface SourceExportResponse {
  exportedCount: number;
  message?: string;
}

function handleApiError(error: unknown): never {
  if (error instanceof Error) {
    console.error('API Error:', error.message);
    throw new Error(`API request failed: ${error.message}`);
  }
  console.error('API Error:', error);
  throw new Error('API request failed with unknown error');
}

/**
 * Fetch with credentials for authenticated requests.
 * This ensures cookies (JWT tokens) are sent with the request.
 */
async function authenticatedFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  return fetch(input, {
    ...init,
    credentials: 'include',
  });
}

// ============================================================================
// Account Sources API Functions
// ============================================================================

/**
 * Get all account sources for the authenticated user.
 * GET /api/v1/accounts/me/sources → { sources: AccountSource[] }
 * Requires authentication
 */
/**
 * Get source configuration (e.g., check if Drive is enabled).
 * GET /api/v1/accounts/me/sources/config → { driveEnabled, supportedTypes }
 * Requires authentication
 */
export async function getSourceConfig(): Promise<SourceConfigResponse> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/config`);
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to get source config: HTTP ${response.status}: ${errorText}`);
    }
    return (await response.json()) as SourceConfigResponse;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function getAccountSources(): Promise<AccountSource[]> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources`);
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    const data = await response.json().catch(() => null);
    
    // Handle both formats: bare array or { sources: [...] }
    if (Array.isArray(data)) {
      return data as AccountSource[];
    }
    
    const listData = data as AccountSourceListResponse;
    if (listData && Array.isArray(listData.sources)) {
      return listData.sources;
    }
    
    // Malformed response - treat as no sources instead of crashing
    return [];
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get a specific account source by ID.
 * GET /api/v1/accounts/me/sources/:id → { source: AccountSource }
 * Requires authentication
 */
export async function getAccountSource(id: string): Promise<AccountSource> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/${id}`);
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (response.status === 404) {
      throw new Error(`Source with ID ${id} not found`);
    }
    const data = (await response.json()) as AccountSourceResponse;
    return data.source;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Create a new account source.
 * POST /api/v1/accounts/me/sources → { AccountSource fields + oauthUrl }
 * Requires authentication
 */
export async function createAccountSource(
  request: AccountSourceCreateRequest
): Promise<AccountSource> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to create source: HTTP ${response.status}: ${errorText}`);
    }
    const data = (await response.json()) as AccountSourceConnectResponse;
    return data;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Initiate OAuth connection for a source.
 * POST /api/v1/accounts/me/sources/:id/connect → { oAuthURL }
 * Requires authentication
 */
export async function connectAccountSource(
  sourceId: string,
  redirectUri: string
): Promise<string> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}/connect`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ redirectUri }),
      }
    );
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to initiate OAuth: HTTP ${response.status}: ${errorText}`);
    }
    const data = (await response.json()) as SourceConnectResponse;
    return data.oAuthURL;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Update an existing account source.
 * PUT /api/v1/accounts/me/sources/:id → { source: AccountSource }
 * Requires authentication
 */
export async function updateAccountSource(
  sourceId: string,
  request: AccountSourceUpdateRequest
): Promise<AccountSource> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      }
    );
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to update source: HTTP ${response.status}: ${errorText}`);
    }
    const data = (await response.json()) as AccountSourceResponse;
    return data.source;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Delete/disconnect an account source.
 * DELETE /api/v1/accounts/me/sources/:id → 200 on success
 * Requires authentication
 */
export async function deleteAccountSource(sourceId: string): Promise<void> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}`,
      {
        method: 'DELETE',
      }
    );
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to delete source: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Trigger sync for an account source.
 * POST /api/v1/accounts/me/sources/:id/sync → { status: SourceSyncStatus }
 * Requires authentication
 */
export async function syncAccountSource(sourceId: string): Promise<SourceSyncStatus> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}/sync`,
      {
        method: 'POST',
      }
    );
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to sync source: HTTP ${response.status}: ${errorText}`);
    }
    const data = (await response.json()) as SyncStatusResponse;
    return data.status;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get sync status for an account source.
 * GET /api/v1/accounts/me/sources/:id/sync → { status, lastSyncedAt, errorMessage }
 * Requires authentication
 */
export async function getSyncStatus(sourceId: string): Promise<SyncStatusResponse> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}/sync`
    );
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to get sync status: HTTP ${response.status}: ${errorText}`);
    }
    return (await response.json()) as SyncStatusResponse;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Import recipes from an account source.
 * PATCH /api/v1/accounts/me/sources/:id/recipes → { importedCount, message }
 * Note: Backend endpoint uses /recipes with PATCH method, not /import with POST
 * Requires authentication
 */
export async function importFromAccountSource(
  sourceId: string,
  options?: { force?: boolean }
): Promise<SourceImportResponse> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}/recipes`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(options || {}),
      }
    );
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to import: HTTP ${response.status}: ${errorText}`);
    }
    return (await response.json()) as SourceImportResponse;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Export recipes to an account source (where supported).
 * POST /api/v1/accounts/me/sources/:id/recipes → { exportedCount, message }
 * Note: Backend endpoint uses /recipes, not /export
 * Requires authentication
 */
export async function exportToAccountSource(
  sourceId: string,
  recipeIds: string[]
): Promise<SourceExportResponse> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}/recipes`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ recipeIds }),
      }
    );
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required');
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to export: HTTP ${response.status}: ${errorText}`);
    }
    return (await response.json()) as SourceExportResponse;
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================================================
// Source Configuration Helpers
// ============================================================================

/**
 * Default configuration for Google Drive sources
 */
export function getGoogleDriveConfig(): SourceConfig {
  return {
    enabled: true,
    autoSync: false,
    syncInterval: 86400, // 24 hours in seconds
  };
}

/**
 * Default configuration for Local sources
 */
export function getLocalConfig(): SourceConfig {
  return {
    enabled: true,
    autoSync: false,
  };
}

/**
 * Get default configuration for a source type
 */
export function getDefaultSourceConfig(type: SourceType): SourceConfig {
  switch (type) {
    case 'google-drive':
      return getGoogleDriveConfig();
    case 'local':
      return getLocalConfig();
    default:
      return { enabled: true };
  }
}

// ============================================================================
// Legacy Functions (Backward Compatibility)
// ============================================================================

/**
 * Legacy: Get available source types that can be connected.
 * @deprecated Use createAccountSource() instead
 */
export async function getAvailableSources(): Promise<Record<string, { name: string; type: SourceType }>> {
  return {
    'google-drive': { name: 'Google Drive', type: 'google-drive' },
    'local': { name: 'Local Files', type: 'local' },
  };
}

/**
 * Legacy: Sync a source's recipes.
 * @deprecated Use syncAccountSource() instead
 */
export async function syncSource(sourceId: string): Promise<void> {
  await syncAccountSource(sourceId);
}

/**
 * Legacy: Disconnect a source.
 * @deprecated Use deleteAccountSource() instead
 */
export async function disconnectSource(sourceId: string): Promise<void> {
  await deleteAccountSource(sourceId);
}

/**
 * Legacy: Connect a source (redirects to OAuth).
 * @deprecated Use connectAccountSource() instead
 */
export async function connectSource(sourceId: string, redirect: string): Promise<string> {
  return connectAccountSource(sourceId, redirect);
}
