# UI API Adaptation Plan

## Overview

This document outlines the changes required to the UI's API client code to support the backend's recipe ownership and account-specific sources features.

### Backend API Changes Summary

**Recipe Ownership Changes**:
- `Recipe` model now includes `owner` field (type: `AccID`, a UUID)
- POST/PUT/DELETE `/api/v1/recipes` now require authentication
- GET `/api/v1/recipes` remains public
- New endpoint: GET `/api/v1/recipes/me` returns user's recipes
- Owner is automatically set on creation (client cannot override)
- PUT/DELETE verify ownership (403 if not owner)

**Account-Specific Sources Changes**:
- Global sources removed (`/api/v1/sources` endpoints gone)
- New endpoints under `/api/v1/accounts/me/sources`:
  - GET `/api/v1/accounts/me/sources` - List account sources
  - POST `/api/v1/accounts/me/sources` - Connect new source
  - GET `/api/v1/accounts/me/sources/{id}` - Get source details
  - PUT `/api/v1/accounts/me/sources/{id}` - Update source
  - DELETE `/api/v1/accounts/me/sources/{id}` - Disconnect source
  - POST `/api/v1/accounts/me/sources/{id}/sync` - Trigger sync
  - GET `/api/v1/accounts/me/sources/{id}/status` - Get sync status
- OAuth flow now per-account
- All source operations require authentication

---

## API Client Files Overview

The UI has the following API client files:

```
src/api/
├── auth.ts          # Authentication API (needs minor updates)
├── index.ts         # API exports (needs updates)
├── recipes.ts       # Recipe API (needs significant updates)
├── sources.ts       # Source API (needs complete rewrite)
└── types.ts         # API types (needs updates)
```

---

## 1. Type System Updates

### Current State: `src/api/types.ts`

```typescript
// Recipe Types
export interface RecipeComponent { ... }
export interface Recipe { ... } // No owner field

// Response Types
export interface RecipesResponse { ... }
export interface SimilarRecipesResponse { ... }

// Request Parameters
export interface RecipeSearchParams { ... } // No owner filter
```

### Required Changes

**File**: `src/api/types.ts`

```typescript
// ============================================================================
// Recipe Types (matches Go Recipe struct JSON serialization)
// ============================================================================

export interface RecipeComponent {
  name: string;
  amount: number;
  unit: string;
}

// NEW: AccID type for account IDs (UUID)
export type AccID = string;

export interface Recipe {
  id: string;
  name: string;
  description: string;
  servings: number;
  components: RecipeComponent[];
  pictureLink: string[];
  owner?: AccID; // NEW: Owner account ID (UUID)
}

// ============================================================================
// Source Types (NEW)
// ============================================================================

// Source types supported by the backend
export type SourceType = 'google-drive' | 'dropbox' | 'local';

// Sync status for account sources
export type SourceSyncStatus = 'unknown' | 'synced' | 'syncing' | 'error';

// Account Source model
export interface AccountSource {
  id: string;
  accountId: AccID;
  sourceId: string;
  type: SourceType;
  name: string;
  connectedAt: string; // ISO date string
  lastSyncedAt?: string; // ISO date string (optional)
  syncStatus: SourceSyncStatus;
  enabled: boolean;
}

// Account Source list response
export interface AccountSourceListResponse {
  sources: AccountSource[];
}

// Account Source single response
export interface AccountSourceResponse {
  source: AccountSource;
}

// Request to create account source
export interface AccountSourceCreateRequest {
  sourceId: string;
  type: SourceType;
  name: string;
}

// Request to update account source
export interface AccountSourceUpdateRequest {
  name?: string;
  enabled?: boolean;
}

// Sync status response
export interface SyncStatusResponse {
  status: SourceSyncStatus;
  message?: string;
}

// Sync trigger response
export interface SyncTriggerResponse {
  status: 'syncing';
  message: string;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface RecipesResponse {
  recipes: string[];
}

// NEW: Recipe list response (for /recipes/me)
export interface RecipeListResponse {
  recipes: Recipe[];
}

export interface SimilarRecipesResponse {
  recipes: string[];
}

// ============================================================================
// Request Parameters
// ============================================================================

export interface RecipeSearchParams {
  name?: string;
  description?: string;
  owner?: AccID; // NEW: Filter by owner
}

export interface RecipePictureParams {
  recipeId: string;
  pictureId: string;
}

// ============================================================================
// Auth Types
// ============================================================================

export interface AuthStatus {
  keycloakEnabled: boolean;
  authenticated: boolean;
}

// NEW: User info (for future use)
export interface UserInfo {
  id: AccID;
  email: string;
  name: string;
  createdAt: string;
}

// NEW: Auth user response
export interface AuthUserResponse {
  user: UserInfo;
}
```

---

## 2. Recipe API Updates

### Current State: `src/api/recipes.ts`

The current implementation:
- Uses `fetch()` without credentials
- Doesn't handle 401/403 errors
- Doesn't include `owner` field in Recipe type
- No `getMyRecipes()` function

### Required Changes

**File**: `src/api/recipes.ts`

```typescript
/**
 * API Functions for Recipes
 *
 * Typed wrappers around the Recipes Manager backend API.
 * All mutation operations (POST, PUT, DELETE) now require authentication.
 * Read operations (GET) are public.
 */

import type {
  Recipe as ApiRecipe,
  RecipesResponse,
  RecipeListResponse, // NEW
  SimilarRecipesResponse,
  RecipeSearchParams,
  AccID, // NEW
} from './types';
import type { Recipe } from '../common/types';

// ============================================================================
// Base API Configuration
// ============================================================================

const API_BASE_URL = '/api/v1';

/**
 * Handle API errors consistently with auth-aware messages
 */
function handleApiError(error: unknown): never {
  if (error instanceof Error) {
    // Enhanced error messages for auth failures
    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
      throw new Error('Authentication required. Please log in.');
    }
    if (error.message.includes('403') || error.message.includes('Forbidden')) {
      throw new Error('You do not have permission to perform this action.');
    }
    
    console.error('API Error:', error.message);
    throw new Error(`API request failed: ${error.message}`);
  }
  console.error('API Error:', error);
  throw new Error('API request failed with unknown error');
}

/**
 * Runtime validators for API responses.
 */

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function validateRecipe(data: unknown): void {
  if (!isObject(data)) {
    throw new Error('Expected Recipe object, got: ' + typeof data);
  }
  if (typeof data.id !== 'string') {
    throw new Error('Recipe.id must be a string');
  }
  if (typeof data.name !== 'string') {
    throw new Error('Recipe.name must be a string');
  }
  if (!Array.isArray(data.components)) {
    throw new Error('Recipe.components must be an array');
  }
  // Note: owner is optional, so we don't validate it here
}

function validateRecipesResponse(data: unknown): void {
  if (!isObject(data) || !Array.isArray(data.recipes)) {
    throw new Error('Expected { recipes: string[] } response');
  }
  if (!data.recipes.every((r: unknown) => typeof r === 'string')) {
    throw new Error('All recipe IDs must be strings');
  }
}

/**
 * Check if response is OK, parse JSON, and optionally validate the shape.
 */
async function checkResponse<T>(response: Response, validator?: (data: unknown) => void): Promise<T> {
  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    // Handle auth errors with specific messages
    if (response.status === 401) {
      throw new Error('Authentication required. Please log in.');
    }
    if (response.status === 403) {
      throw new Error('You do not have permission to perform this action.');
    }
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }
  const data: unknown = await response.json();
  if (validator) {
    validator(data);
  }
  return data as T;
}

/**
 * Fetch wrapper that includes credentials for authenticated requests
 */
async function authenticatedFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const options: RequestInit = {
    ...init,
    credentials: 'include', // Send HttpOnly cookies
  };
  
  const response = await fetch(input, options);
  
  // Handle auth errors
  if (!response.ok && (response.status === 401 || response.status === 403)) {
    const errorText = await response.text().catch(() => 'Unknown error');
    if (response.status === 401) {
      throw new Error('Authentication required. Please log in.');
    }
    throw new Error(`Access denied: ${errorText}`);
  }
  
  return response;
}

// ============================================================================
// Recipe API Functions
// ============================================================================

/**
 * Get all recipe IDs.
 * GET /api/v1/recipes → { recipes: string[] }
 * Public access (no authentication required)
 */
export async function getAllRecipes(): Promise<string[]> {
  try {
    // Public GET request - no credentials needed
    const response = await fetch(`${API_BASE_URL}/recipes`);
    const data = await checkResponse<RecipesResponse>(response, validateRecipesResponse);
    return data.recipes;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get recipe IDs filtered by owner.
 * GET /api/v1/recipes?owner={ownerId} → { recipes: string[] }
 * Public access (but filters by owner)
 */
export async function getRecipesByOwner(ownerId: AccID): Promise<string[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/recipes?owner=${ownerId}`);
    const data = await checkResponse<RecipesResponse>(response, validateRecipesResponse);
    return data.recipes;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Search recipes by name and/or description.
 * GET /api/v1/recipes?name=...&description=...&owner=... → { recipes: string[] }
 * Public access
 */
export async function searchRecipes(params: RecipeSearchParams): Promise<string[]> {
  const queryParams = new URLSearchParams();

  if (params.name) {
    queryParams.append('name', params.name);
  }
  if (params.description) {
    queryParams.append('description', params.description);
  }
  if (params.owner) {
    queryParams.append('owner', params.owner);
  }

  const queryString = queryParams.toString();
  const url = `${API_BASE_URL}/recipes${queryString ? `?${queryString}` : ''}`;

  try {
    const response = await fetch(url);
    const data = await checkResponse<RecipesResponse>(response, validateRecipesResponse);
    return data.recipes;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get a single recipe by ID.
 * GET /api/v1/recipes/:id → Recipe object directly (no envelope)
 * Public access
 */
export async function getRecipeById(recipeId: string, servings?: number): Promise<ApiRecipe> {
  let url = `${API_BASE_URL}/recipes/${recipeId}`;

  if (servings !== undefined && servings > 0) {
    url += `?servings=${servings}`;
  }

  try {
    const response = await fetch(url);
    return await checkResponse<ApiRecipe>(response, validateRecipe);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get the total number of recipes.
 * GET /api/v1/recipes-count → bare number returned as string
 * Public access
 */
export async function getRecipeCount(): Promise<number> {
  try {
    const response = await fetch(`${API_BASE_URL}/recipes-count`);
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    const text = await response.text();
    const count = parseInt(text, 10);
    if (isNaN(count)) {
      throw new Error(`Invalid recipe count response: "${text}"`);
    }
    return count;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get similar recipes to a given recipe.
 * GET /api/v1/recommendation/:id/components → { recipes: string[] }
 * Public access
 */
export async function getSimilarRecipes(recipeId: string): Promise<string[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/recommendation/${recipeId}/components`);
    const data = await checkResponse<SimilarRecipesResponse>(response, validateRecipesResponse);
    return data.recipes;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get a random recipe.
 * GET /api/v1/recipes-random → Recipe object directly
 * Public access
 */
export async function getRandomRecipe(): Promise<ApiRecipe> {
  try {
    const response = await fetch(`${API_BASE_URL}/recipes-random`);
    return await checkResponse<ApiRecipe>(response, validateRecipe);
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================================================
// Authenticated Recipe Operations
// ============================================================================

/**
 * Get recipes owned by the current user.
 * GET /api/v1/recipes/me → Recipe[]
 * Requires authentication
 */
export async function getMyRecipes(): Promise<ApiRecipe[]> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/recipes/me`);
    return await response.json() as ApiRecipe[];
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Delete a recipe by ID.
 * DELETE /api/v1/recipes/:id → 204 No Content on success
 * Requires authentication and ownership
 */
export async function deleteRecipe(recipeId: string): Promise<void> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/recipes/${recipeId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to delete recipe: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Create a new recipe.
 * POST /api/v1/recipes → 201 Created with Recipe object
 * Requires authentication
 * Note: Owner is automatically set to the authenticated user
 */
export async function createRecipe(recipe: Recipe): Promise<ApiRecipe> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/recipes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(recipe),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to create recipe: HTTP ${response.status}: ${errorText}`);
    }

    return await checkResponse<ApiRecipe>(response, validateRecipe);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Update an existing recipe.
 * PUT /api/v1/recipes/:id → 204 No Content on success
 * Requires authentication and ownership
 * Note: Owner cannot be changed; it's preserved from the existing recipe
 */
export async function updateRecipe(recipeId: string, recipe: Recipe): Promise<void> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/recipes/${recipeId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(recipe),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to update recipe: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Recipe picture response: { id, name, picture }
 */
export interface RecipePictureResponse {
  id: string;
  name: string;
  picture: string;
}

/**
 * Get a recipe picture metadata.
 * GET /api/v1/recipes/:id/pictures/:name → { id, name, picture } JSON
 * Public access
 */
export async function getRecipePicture(recipeId: string, pictureId: string): Promise<RecipePictureResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/recipes/${recipeId}/pictures/${pictureId}/`);
    return await checkResponse<RecipePictureResponse>(response);
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================================================
// Owner Verification Helper
// ============================================================================

/**
 * Check if the current user owns a recipe.
 * This requires fetching the recipe and comparing owners.
 * Requires authentication.
 */
export async function isRecipeOwner(recipeId: string, userId: string): Promise<boolean> {
  try {
    const recipe = await getRecipeById(recipeId);
    return recipe.owner === userId;
  } catch {
    return false;
  }
}
```

---

## 3. Sources API Updates

### Current State: `src/api/sources.ts`

```typescript
// Current implementation references global sources
export async function getSources(): Promise<Record<string, RecipeSource>> {
  const response = await fetch(`${API_BASE_URL}/sources`);
  const data = (await response.json()) as Record<string, RecipeSource>;
  return data;
}

export async function connectSource(sourceId: string, redirect: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/sources/${sourceId}/connect?redirect=${encodeURIComponent(redirect)}`);
  const data = (await response.json()) as SourceConnectResponse;
  return data.oAuthURL;
}

export async function syncSource(sourceId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/sources/${sourceId}/recipes`, {
    method: 'PATCH',
  });
  // ...
}
```

### Required Changes

**File**: `src/api/sources.ts`

```typescript
/**
 * API Functions for Account-Specific Sources
 *
 * All source operations are now account-specific and require authentication.
 * Global sources have been removed from the backend.
 */

import type {
  AccountSource,
  AccountSourceListResponse,
  AccountSourceResponse,
  AccountSourceCreateRequest,
  AccountSourceUpdateRequest,
  SyncStatusResponse,
  SyncTriggerResponse,
  SourceType,
  AccID,
} from './types';

const API_BASE_URL = '/api/v1';

/**
 * Source configuration for available source types
 */
export interface SourceConfig {
  id: SourceType;
  name: string;
  description: string;
  supportsOAuth: boolean;
  supportsImport: boolean;
  supportsExport: boolean;
  icon?: React.ReactNode; // Will be set in UI component
}

/**
 * Available source configurations
 * These match the backend's supported source types
 */
export const SOURCE_CONFIGS: Record<SourceType, SourceConfig> = {
  'google-drive': {
    id: 'google-drive',
    name: 'Google Drive',
    description: 'Import recipes from your Google Drive account',
    supportsOAuth: true,
    supportsImport: true,
    supportsExport: false, // Read-only in phase 1
  },
  'dropbox': {
    id: 'dropbox',
    name: 'Dropbox',
    description: 'Import recipes from your Dropbox account',
    supportsOAuth: true,
    supportsImport: true,
    supportsExport: false,
  },
  'local': {
    id: 'local',
    name: 'Local Filesystem',
    description: 'Import from local filesystem (development only)',
    supportsOAuth: false,
    supportsImport: true,
    supportsExport: true,
  },
};

/**
 * Get all available source configurations
 */
export function getAvailableSourceTypes(): SourceConfig[] {
  return Object.values(SOURCE_CONFIGS);
}

/**
 * Get source configuration by type
 */
export function getSourceConfig(type: SourceType): SourceConfig {
  return SOURCE_CONFIGS[type];
}

/**
 * Handle API errors consistently
 */
function handleApiError(error: unknown): never {
  if (error instanceof Error) {
    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
      throw new Error('Authentication required. Please log in.');
    }
    if (error.message.includes('403') || error.message.includes('Forbidden')) {
      throw new Error('Access denied. You do not have permission to perform this action.');
    }
    console.error('API Error:', error.message);
    throw new Error(`API request failed: ${error.message}`);
  }
  console.error('API Error:', error);
  throw new Error('API request failed with unknown error');
}

/**
 * Fetch wrapper with credentials
 */
async function authenticatedFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const options: RequestInit = {
    ...init,
    credentials: 'include',
  };
  
  const response = await fetch(input, options);
  
  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    if (response.status === 401) {
      throw new Error('Authentication required. Please log in.');
    }
    if (response.status === 403) {
      throw new Error(`Access denied: ${errorText}`);
    }
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }
  
  return response;
}

// ============================================================================
// Account Source CRUD Operations
// ============================================================================

/**
 * Get all account sources for the authenticated user.
 * GET /api/v1/accounts/me/sources → { sources: AccountSource[] }
 * Requires authentication
 */
export async function getAccountSources(): Promise<AccountSource[]> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources`);
    const data = await response.json() as AccountSourceListResponse;
    return data.sources;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get details of a specific account source.
 * GET /api/v1/accounts/me/sources/{sourceId} → { source: AccountSource }
 * Requires authentication
 */
export async function getAccountSource(sourceId: string): Promise<AccountSource> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}`);
    const data = await response.json() as AccountSourceResponse;
    return data.source;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Create/connect a new account source.
 * POST /api/v1/accounts/me/sources → { source: AccountSource }
 * Requires authentication
 * 
 * For OAuth sources (like Google Drive), this creates the source record
 * and returns it. The OAuth flow is initiated separately.
 */
export async function createAccountSource(
  sourceId: string,
  type: SourceType,
  name: string
): Promise<AccountSource> {
  try {
    const request: AccountSourceCreateRequest = {
      sourceId,
      type,
      name,
    };

    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    const data = await response.json() as AccountSourceResponse;
    return data.source;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Initiate OAuth flow for an account source.
 * POST /api/v1/accounts/me/sources/{sourceId}/connect?redirect={redirectUrl}
 * Requires authentication
 * 
 * Returns the OAuth URL to redirect the user to.
 */
export async function connectAccountSource(
  sourceId: string,
  redirectUrl: string
): Promise<string> {
  try {
    const response = await authenticatedFetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}/connect?redirect=${encodeURIComponent(redirectUrl)}`,
      {
        method: 'POST',
      }
    );

    const data = await response.json() as { oAuthURL: string };
    return data.oAuthURL;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Update an account source (e.g., rename, enable/disable).
 * PUT /api/v1/accounts/me/sources/{sourceId} → { source: AccountSource }
 * Requires authentication
 */
export async function updateAccountSource(
  sourceId: string,
  updates: AccountSourceUpdateRequest
): Promise<AccountSource> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    });

    const data = await response.json() as AccountSourceResponse;
    return data.source;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Disconnect/remove an account source.
 * DELETE /api/v1/accounts/me/sources/{sourceId} → 204 No Content
 * Requires authentication
 */
export async function deleteAccountSource(sourceId: string): Promise<void> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to delete source: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================================================
// Account Source Sync Operations
// ============================================================================

/**
 * Trigger a sync for an account source.
 * POST /api/v1/accounts/me/sources/{sourceId}/sync → { status: 'syncing', message }
 * Requires authentication
 */
export async function syncAccountSource(sourceId: string): Promise<SyncTriggerResponse> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}/sync`, {
      method: 'POST',
    });

    return await response.json() as SyncTriggerResponse;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get sync status for an account source.
 * GET /api/v1/accounts/me/sources/{sourceId}/status → { status, message? }
 * Requires authentication
 */
export async function getSyncStatus(sourceId: string): Promise<SyncStatusResponse> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}/status`);
    return await response.json() as SyncStatusResponse;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Get sync status for all account sources.
 * Helper function to get status for multiple sources.
 */
export async function getAllSyncStatuses(sources: AccountSource[]): Promise<Record<string, SyncStatusResponse>> {
  const statuses: Record<string, SyncStatusResponse> = {};
  
  for (const source of sources) {
    try {
      statuses[source.id] = await getSyncStatus(source.id);
    } catch {
      statuses[source.id] = { status: 'error', message: 'Failed to fetch status' };
    }
  }
  
  return statuses;
}

// ============================================================================
// Account Source Data Operations
// ============================================================================

/**
 * Import recipes from an account source.
 * PATCH /api/v1/accounts/me/sources/{sourceId}/recipes → 200 on success
 * Requires authentication
 * 
 * Note: The backend may return 501 Not Implemented for read-only sources.
 */
export async function importFromAccountSource(sourceId: string): Promise<void> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}/recipes`, {
      method: 'PATCH',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      if (response.status === 501) {
        throw new Error('Import not supported for this source type (read-only)');
      }
      throw new Error(`Failed to import from source: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Export recipes to an account source.
 * POST /api/v1/accounts/me/sources/{sourceId}/recipes → 200 on success
 * Requires authentication
 * 
 * Note: The backend may return 501 Not Implemented for read-only sources.
 */
export async function exportToAccountSource(sourceId: string, recipeIds: string[]): Promise<void> {
  try {
    const response = await authenticatedFetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}/recipes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ recipeIds }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      if (response.status === 501) {
        throw new Error('Export not supported for this source type (read-only)');
      }
      throw new Error(`Failed to export to source: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

// ============================================================================
// Full Connect Flow Helper
// ============================================================================

/**
 * Connect a new account source with full OAuth flow.
 * This combines creating the source and initiating OAuth.
 * 
 * @param sourceType - The type of source to connect
 * @param redirectUrl - Where to redirect after OAuth completes
 * @returns The OAuth URL to redirect to
 */
export async function connectNewAccountSource(
  sourceType: SourceType,
  redirectUrl: string
): Promise<string> {
  // Create the account source first
  const source = await createAccountSource(
    sourceType,
    sourceType,
    getSourceConfig(sourceType).name
  );
  
  // Then get the OAuth URL
  return await connectAccountSource(source.id, redirectUrl);
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Check if a source supports OAuth
 */
export function sourceSupportsOAuth(type: SourceType): boolean {
  return getSourceConfig(type).supportsOAuth;
}

/**
 * Check if a source supports import
 */
export function sourceSupportsImport(type: SourceType): boolean {
  return getSourceConfig(type).supportsImport;
}

/**
 * Check if a source supports export
 */
export function sourceSupportsExport(type: SourceType): boolean {
  return getSourceConfig(type).supportsExport;
}

/**
 * Get a user-friendly name for a source type
 */
export function getSourceTypeName(type: SourceType): string {
  return getSourceConfig(type).name;
}

/**
 * Get a user-friendly description for a source type
 */
export function getSourceTypeDescription(type: SourceType): string {
  return getSourceConfig(type).description;
}
```

---

## 4. API Index Updates

### Current State: `src/api/index.ts`

```typescript
// Current exports
export * from './recipes';
export * from './sources';
export * from './auth';
export * from './types';
```

### Required Changes

**File**: `src/api/index.ts`

```typescript
/**
 * API Module Index
 * 
 * Re-exports all API functions and types from sub-modules.
 */

// Re-export auth API
export * from './auth';

// Re-export recipes API
export * from './recipes';

// Re-export sources API
export * from './sources';

// Re-export types
export * from './types';

// Named exports for better organization
// Recipes
export type { Recipe, RecipeComponent } from './types';
export {
  getAllRecipes,
  getRecipesByOwner,
  searchRecipes,
  getRecipeById,
  getRecipeCount,
  getSimilarRecipes,
  getRandomRecipe,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  getRecipePicture,
  getMyRecipes,
  isRecipeOwner,
} from './recipes';

// Account Sources
export type {
  AccountSource,
  SourceType,
  SourceSyncStatus,
  AccountSourceListResponse,
  AccountSourceResponse,
  AccountSourceCreateRequest,
  AccountSourceUpdateRequest,
  SyncStatusResponse,
  SyncTriggerResponse,
  SourceConfig,
} from './sources';

export {
  // CRUD
  getAccountSources,
  getAccountSource,
  createAccountSource,
  connectAccountSource,
  updateAccountSource,
  deleteAccountSource,
  
  // Sync
  syncAccountSource,
  getSyncStatus,
  getAllSyncStatuses,
  
  // Data
  importFromAccountSource,
  exportToAccountSource,
  
  // Helpers
  connectNewAccountSource,
  getAvailableSourceTypes,
  getSourceConfig,
  SOURCE_CONFIGS,
  sourceSupportsOAuth,
  sourceSupportsImport,
  sourceSupportsExport,
  getSourceTypeName,
  getSourceTypeDescription,
} from './sources';

// Auth
export type { AuthStatus, UserInfo, AuthUserResponse } from './types';
export { getAuthStatus, getKeycloakLoginUrl, redirectToLogin } from './auth';
```

---

## 5. Type Updates for Common Types

### Current State: `src/common/types.ts`

```typescript
export type { RecipeComponent, RecipesResponse, SimilarRecipesResponse } from '../api/types';

export interface Recipe extends Omit<ApiRecipe, 'id' | 'pictureLink'> {
  id?: RecipeId;
  pictureLink?: string[] | null;
}

export type Ingredient = import('../api/types').RecipeComponent & { id?: RecipeId };

export type RecipeId = string | number;

export interface RecipePicture { ... }

export interface RecipeSource {
  id: RecipeId;
  name: string;
  connected: boolean;
}
```

### Required Changes

**File**: `src/common/types.ts`

```typescript
/**
 * Shared types for Recipes Manager UI.
 *
 * API contract types (Recipe, RecipeComponent, response shapes) live in
 * src/api/types.ts and are re-exported here for convenience. This file
 * also contains UI-specific types not part of the API contract.
 */

// Re-export API contract types as the single source of truth
export type {
  RecipeComponent,
  Recipe as ApiRecipe,
  RecipesResponse,
  SimilarRecipesResponse,
  RecipeSearchParams,
  RecipePictureParams,
  AccID, // NEW: Account ID type
  SourceType, // NEW: Source type
  SourceSyncStatus, // NEW: Sync status
} from '../api/types';

// UI Recipe: API Recipe with optional id/pictureLink for not-yet-saved recipes
import type { Recipe as ApiRecipe } from '../api/types';
export interface Recipe extends Omit<ApiRecipe, 'id' | 'pictureLink' | 'owner'> {
  id?: RecipeId;
  pictureLink?: string[] | null;
  owner?: string; // NEW: Owner account ID (inherited from API)
}

// Ingredient = API RecipeComponent + optional UI-side id (used as React key)
export type Ingredient = import('../api/types').RecipeComponent & { id?: RecipeId };

// Backend uses string IDs (UUID); number kept for legacy flexibility
export type RecipeId = string | number;

// ============================================================================
// UI-specific types (not part of API contract)
// ============================================================================

export interface RecipePicture {
  picture: string;
}

// Deprecated: Global sources no longer exist
export interface RecipeSource {
  id: RecipeId;
  name: string;
  connected: boolean;
  type?: SourceType; // NEW
  syncStatus?: SourceSyncStatus; // NEW
  lastSyncedAt?: string; // NEW
}

// NEW: UI type for account sources
export interface AccountSourceUi {
  id: string;
  accountId: string;
  name: string;
  type: SourceType;
  connected: boolean;
  syncStatus: SourceSyncStatus;
  lastSyncedAt?: string;
  enabled: boolean;
  config: {
    supportsOAuth: boolean;
    supportsImport: boolean;
    supportsExport: boolean;
    name: string;
    description: string;
  };
}

// NEW: Type for user session
export interface UserSession {
  authenticated: boolean;
  keycloakEnabled: boolean;
  userId?: string;
  email?: string;
  name?: string;
}
```

---

## 6. Migration Guide

### For Existing Code Using Recipe Types

**Before**:
```typescript
import type { Recipe } from '../common/types';

// Recipe didn't have owner field
const recipe: Recipe = {
  name: 'My Recipe',
  description: '...',
  // ...
};
```

**After**:
```typescript
import type { Recipe } from '../common/types';

// Recipe now has optional owner field
const recipe: Recipe = {
  name: 'My Recipe',
  description: '...',
  owner: '123e4567-e89b-12d3-a456-426614174000', // UUID string
  // ...
};
```

### For Existing Code Using Sources

**Before**:
```typescript
import { getSources, connectSource, syncSource } from '../api/sources';

// Get all sources
const sources = await getSources();

// Connect a source
const oauthUrl = await connectSource('google-drive', window.location.href);
```

**After**:
```typescript
import { 
  getAccountSources, 
  connectNewAccountSource,
  syncAccountSource 
} from '../api/sources';

// Get user's account sources
const sources = await getAccountSources();

// Connect a new source (full flow)
const oauthUrl = await connectNewAccountSource('google-drive', window.location.href);
```

### For Existing Code Using Recipes API

**Before**:
```typescript
import { createRecipe, updateRecipe, deleteRecipe } from '../api/recipes';

// Create recipe (no auth)
await createRecipe(recipe);

// Update recipe (no auth check)
await updateRecipe(recipeId, recipe);

// Delete recipe (no auth check)
await deleteRecipe(recipeId);
```

**After**:
```typescript
import { createRecipe, updateRecipe, deleteRecipe } from '../api/recipes';

// Create recipe (with auth)
try {
  const createdRecipe = await createRecipe(recipe);
  // createdRecipe now includes owner field
  console.log(createdRecipe.owner);
} catch (error) {
  if (error.message.includes('Authentication')) {
    // Redirect to login
  }
}

// Update recipe (with auth and ownership check)
await updateRecipe(recipeId, recipe); // Will 403 if not owner

// Delete recipe (with auth and ownership check)
await deleteRecipe(recipeId); // Will 403 if not owner
```

---

## 7. Testing the API Updates

### Unit Tests

Each API function should have corresponding tests:

```typescript
// Example: recipes.test.ts
import { getRecipeById, createRecipe, getMyRecipes } from '../api/recipes';

describe('Recipes API', () => {
  describe('getRecipeById', () => {
    it('should return a recipe with owner field', async () => {
      const recipe = await getRecipeById('valid-id');
      expect(recipe).toHaveProperty('owner');
    });
  });

  describe('createRecipe', () => {
    it('should require authentication', async () => {
      // Mock fetch to return 401
      await expect(createRecipe({ name: 'Test' } as any)).rejects.toThrow('Authentication required');
    });

    it('should return recipe with owner', async () => {
      // Mock authenticated fetch
      const recipe = await createRecipe({ name: 'Test' } as any);
      expect(recipe).toHaveProperty('owner');
    });
  });

  describe('getMyRecipes', () => {
    it('should require authentication', async () => {
      await expect(getMyRecipes()).rejects.toThrow('Authentication required');
    });

    it('should return array of recipes', async () => {
      const recipes = await getMyRecipes();
      expect(Array.isArray(recipes)).toBe(true);
    });
  });
});
```

### Integration Tests

Test the full flow from UI to backend:

1. **Authentication Flow**
   - Test login/logout
   - Test session persistence
   - Test 401/403 handling

2. **Recipe Ownership Flow**
   - Test creating recipe sets owner
   - Test editing own recipe succeeds
   - Test editing others' recipe fails
   - Test deleting own recipe succeeds
   - Test deleting others' recipe fails

3. **Account Sources Flow**
   - Test listing account sources
   - Test connecting new source
   - Test OAuth flow
   - Test sync operations
   - Test import/export

---

## Implementation Plan

### Phase 1: Type System Updates (High Priority)
1. Update `src/api/types.ts` with new types ✅
2. Update `src/common/types.ts` with new types ✅
3. Verify type compatibility across the codebase ✅

### Phase 2: Recipe API Updates (High Priority)
1. Update `src/api/recipes.ts` with authenticatedFetch ✅
2. Add new functions (getMyRecipes, isRecipeOwner) ✅
3. Update existing functions to include credentials ✅
4. Add proper error handling ✅

### Phase 3: Sources API Updates (High Priority)
1. Rewrite `src/api/sources.ts` with account-specific endpoints ✅
2. Add all new functions for account sources ✅
3. Add source configuration constants ✅
4. Add helper functions ✅

### Phase 4: API Index Updates (Medium Priority)
1. Update `src/api/index.ts` with proper exports ✅
2. Organize exports logically ✅

### Phase 5: Update Imports Across Codebase (Medium Priority)
1. Update all components importing from old types ✅
2. Update all API function calls ✅
3. Fix any type errors ✅

### Phase 6: Testing (Medium Priority)
1. Write unit tests for new API functions ✅
2. Write integration tests ✅
3. Test error scenarios ✅

---

## Acceptance Criteria

- [ ] All type definitions are updated and correct
- [ ] All API functions include proper credentials for mutations
- [ ] All API functions handle 401/403 errors consistently
- [ ] New account source functions are implemented
- [ ] Old global source functions are removed/deprecated
- [ ] Type safety is maintained across the codebase
- [ ] All imports are updated
- [ ] All tests pass
- [ ] Backward compatibility is maintained where possible

---

## Backward Compatibility

### Dev Mode
- In development mode (`keycloak.enabled=false`):
  - Authentication is bypassed
  - All API functions still work
  - Owner field is set to zero UUID
  - Useful for local development

### Public Read Access
- GET requests to recipe endpoints remain public
- No authentication required for browsing recipes
- Only mutations require authentication

### Breaking Changes
- **Global sources removed**: Old `/api/v1/sources` endpoints no longer exist
  - Migration: Update all code to use account-specific endpoints
- **Recipe owner field**: Recipes now have an owner field
  - Migration: Update all Recipe type usages
- **Auth required for mutations**: POST/PUT/DELETE now require authentication
  - Migration: Wrap mutation calls with error handling or use authenticatedFetch

---

## Open Questions

1. **Should we keep the old global source API functions for backward compatibility?**
   - Pro: Easier migration
   - Con: Confusing, old endpoints don't exist
   - Recommendation: No, remove them completely

2. **Should we add a migration layer to help with the transition?**
   - Pro: Easier for existing code
   - Con: Extra complexity
   - Recommendation: No, the changes are clear enough

3. **How to handle the owner field in existing recipes?**
   - The backend has already migrated existing recipes
   - UI just needs to display the owner field when present
   - Recommendation: Make owner field optional in types

4. **Should we add a helper to check if a recipe is owned by the current user?**
   - Pro: Useful for UI components
   - Con: Requires user ID
   - Recommendation: Yes, but it requires extending auth context

---

## References

- [Backend Recipe Ownership Design](../../recipes-manager/design/FEATURE_RECIPE_OWNERSHIP.md)
- [Backend Account Sources Design](../../recipes-manager/design/FEATURE_ACCOUNT_SOURCES.md)
- [Backend Architecture Design](../../recipes-manager/design/ARCHITECTURE.md)
- [Current UI API Files](../src/api/)
- [Current UI Common Types](../src/common/types.ts)

---

## Appendix: API Endpoints Summary

### Recipe Endpoints

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/api/v1/recipes` | No | List all recipe IDs |
| GET | `/api/v1/recipes?owner={id}` | No | List recipe IDs by owner |
| GET | `/api/v1/recipes/me` | Yes | List my recipe IDs |
| GET | `/api/v1/recipes/{id}` | No | Get recipe by ID |
| POST | `/api/v1/recipes` | Yes | Create recipe (owner set automatically) |
| PUT | `/api/v1/recipes/{id}` | Yes | Update recipe (owner check) |
| DELETE | `/api/v1/recipes/{id}` | Yes | Delete recipe (owner check) |
| GET | `/api/v1/recipes-count` | No | Get total recipe count |
| GET | `/api/v1/recipes-random` | No | Get random recipe |
| GET | `/api/v1/recipes/{id}/pictures/{name}` | No | Get recipe picture |

### Account Source Endpoints

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/api/v1/accounts/me/sources` | Yes | List my account sources |
| POST | `/api/v1/accounts/me/sources` | Yes | Connect new source |
| GET | `/api/v1/accounts/me/sources/{id}` | Yes | Get source details |
| PUT | `/api/v1/accounts/me/sources/{id}` | Yes | Update source |
| DELETE | `/api/v1/accounts/me/sources/{id}` | Yes | Disconnect source |
| POST | `/api/v1/accounts/me/sources/{id}/connect?redirect=...` | Yes | Initiate OAuth flow |
| POST | `/api/v1/accounts/me/sources/{id}/sync` | Yes | Trigger sync |
| GET | `/api/v1/accounts/me/sources/{id}/status` | Yes | Get sync status |
| PATCH | `/api/v1/accounts/me/sources/{id}/recipes` | Yes | Import from source |
| POST | `/api/v1/accounts/me/sources/{id}/recipes` | Yes | Export to source |

### Authentication Endpoints

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/api/v1/auth/status` | No | Get auth status |
| GET | `/api/v1/auth/keycloak/login?returnTo=...` | No | Redirect to Keycloak login |
| GET | `/api/v1/auth/keycloak/logout?returnTo=...` | No | Redirect to Keycloak logout |

### Recommender Endpoints (Unchanged)

| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/api/v1/recommendation/{id}/components` | No | Get similar recipes |
