/**
 * API Functions for Recipe Sources
 *
 * Typed wrappers around the Recipe Sources backend API.
 * Note: All sources are now account-specific.
 */

import type { RecipeSource } from '../common/types';
import type { AccountSourcesResponse } from './types';

const API_BASE_URL = '/api/v1';

export interface SourceConnectResponse {
  oAuthURL: string;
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

/**
 * Get all recipe sources for the current account.
 * GET /api/v1/accounts/me/sources → { sources: Record<string, RecipeSource> }
 * Requires authentication
 */
export async function getAccountSources(): Promise<Record<string, RecipeSource>> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources`);
    if (response.status === 401 || response.status === 403) {
      return {};
    }
    const data = (await response.json()) as AccountSourcesResponse;
    return data.sources;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get available source types that can be connected.
 * GET /api/v1/accounts/me/sources/available → { sources: Record<string, RecipeSource> }
 * Requires authentication
 */
export async function getAvailableSources(): Promise<Record<string, RecipeSource>> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/available`);
    if (response.status === 401 || response.status === 403) {
      return {};
    }
    const data = (await response.json()) as AccountSourcesResponse;
    return data.sources;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get the OAuth connect URL for a source.
 * GET /api/v1/accounts/me/sources/:id/connect?redirect=... → { oAuthURL }
 * Requires authentication
 */
export async function connectSource(sourceId: string, redirect: string): Promise<string> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}/connect?redirect=${encodeURIComponent(redirect)}`
    );
    if (response.status === 401 || response.status === 403) {
      throw new Error('Authentication required to connect source');
    }
    const data = (await response.json()) as SourceConnectResponse;
    return data.oAuthURL;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Trigger an import/sync of a source's recipes.
 * PATCH /api/v1/accounts/me/sources/:id/recipes → 200 on success
 * Requires authentication
 */
export async function syncSource(sourceId: string): Promise<void> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}/recipes`,
      {
        method: 'PATCH',
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to sync source: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Disconnect a source from the account.
 * DELETE /api/v1/accounts/me/sources/:id → 200 on success
 * Requires authentication
 */
export async function disconnectSource(sourceId: string): Promise<void> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}`,
      {
        method: 'DELETE',
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to disconnect source: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Legacy function for backward compatibility.
 * Now redirects to account-specific sources.
 * @deprecated Use getAccountSources() instead
 */
export async function getSources(): Promise<Record<string, RecipeSource>> {
  return getAccountSources();
}
