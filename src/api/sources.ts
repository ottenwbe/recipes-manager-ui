/**
 * API Functions for Recipe Sources
 *
 * Typed wrappers around the Recipe Sources backend API.
 */

import type { RecipeSource } from '../common/types';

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
 * Get all recipe sources.
 * GET /api/v1/sources → Record<string, RecipeSource>
 */
export async function getSources(): Promise<Record<string, RecipeSource>> {
  try {
    const response = await fetch(`${API_BASE_URL}/sources`);
    const data = (await response.json()) as Record<string, RecipeSource>;
    return data;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get the OAuth connect URL for a source.
 * GET /api/v1/sources/:id/connect?redirect=... → { oAuthURL }
 */
export async function connectSource(sourceId: string, redirect: string): Promise<string> {
  try {
    const response = await fetch(`${API_BASE_URL}/sources/${sourceId}/connect?redirect=${encodeURIComponent(redirect)}`);
    const data = (await response.json()) as SourceConnectResponse;
    return data.oAuthURL;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Trigger an import/sync of a source's recipes.
 * PATCH /api/v1/sources/:id/recipes → 200 on success
 */
export async function syncSource(sourceId: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/sources/${sourceId}/recipes`, {
      method: 'PATCH',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to sync source: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}
