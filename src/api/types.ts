/**
 * API Types for Recipes Manager — single source of truth for API contracts.
 *
 * These types mirror the actual backend API:
 * - Go backend (recipes-manager): /api/v1/recipes/*
 * - Python recommender: /api/v1/recommendation/*
 *
 * Verified against:
 * - recipes-manager/recipes/recipes_api.go
 * - recipes-manager/recipes/recipes_model.go
 * - recipes-manager-recommender/analyzer/controller.py
 */

// ============================================================================
// Recipe Types (matches Go Recipe struct JSON serialization)
// ============================================================================

/**
 * Recipe visibility levels
 * - 'public': Visible to all authenticated users
 * - 'private': Only visible to the owner
 */
export type RecipeVisibility = 'public' | 'private';

export interface RecipeComponent {
  name: string;
  amount: number;
  unit: string;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  servings: number;
  components: RecipeComponent[];
  pictureLink: string[];
  /** Account ID (UUID) of the owner — Go model field `Owner` serializes as "owner" */
  owner?: AccID;
  /** Owner's name — Go model field `OwnerName` serializes as "ownerName" */
  ownerName?: string;
  /** Recipe visibility - Phase 2: public (default) or private */
  visibility?: RecipeVisibility;
}

// ============================================================================
// API Response Types (actual backend response shapes)
// ============================================================================

/**
 * GET /api/v1/recipes → { recipes: string[] }
 * (Go: RecipeList struct with json:"recipes")
 */
export interface RecipesResponse {
  recipes: string[];
}

/**
 * GET /api/v1/recipes/me → bare JSON array of full Recipe objects
 * (Go: c.JSON(200, rAPI.recipes.ListByOwner(acc.ID)) — []*models.Recipe, not an envelope)
 * Returns the authenticated user's recipes. Requires authentication.
 */
export type MyRecipesResponse = Recipe[];

/**
 * Response for a single recipe
 */
export interface RecipeResponse {
  recipe: Recipe;
}

/**
 * Request to create a new recipe
 */
export interface RecipeCreateRequest {
  name: string;
  description: string;
  servings: number;
  components: RecipeComponent[];
  pictureLinks?: string[];
  /** Visibility level for the recipe - defaults to 'public' */
  visibility?: RecipeVisibility;
}

/**
 * Request to update an existing recipe
 */
export interface RecipeUpdateRequest {
  name?: string;
  description?: string;
  servings?: number;
  components?: RecipeComponent[];
  pictureLinks?: string[];
  /** Visibility level for the recipe */
  visibility?: RecipeVisibility;
}

/**
 * Response for recipe count
 */
export interface RecipeCountResponse {
  count: number;
}

/**
 * GET /api/v1/recommendation/:id/components → { recipes: string[] }
 * (Python: {"recipes": [...]})
 */
export interface SimilarRecipesResponse {
  recipes: string[];
}

// NOTE: GET /api/v1/recipes/:id returns Recipe directly (c.JSON(200, recipe))
// NOTE: GET /api/v1/recipes-random returns Recipe directly (c.JSON(200, recipe))
// NOTE: GET /api/v1/recipes-count returns bare number as string (c.String)

// ============================================================================
// Source Types
// ============================================================================

/**
 * Account ID type - UUID string for account identification
 */
export type AccID = string;

/**
 * Source types supported by the application
 */
export type SourceType = 'google-drive' | 'local';

/**
 * Sync status for account sources
 */
export type SourceSyncStatus = 'unknown' | 'synced' | 'syncing' | 'error';

/**
 * Configuration for a source
 */
export interface SourceConfig {
  enabled: boolean;
  autoSync?: boolean;
  syncInterval?: number; // in seconds
  [key: string]: unknown; // Allow additional type-specific config
}

/**
 * Account-specific source from the backend
 */
export interface AccountSource {
  /** ID of this account-source mapping (used as React key only) */
  id: string;
  /** External source identifier — what the backend API routes address sources by */
  sourceId: string;
  name: string;
  type: SourceType;
  accountId: AccID;
  syncStatus: SourceSyncStatus;
  lastSyncedAt?: string; // ISO date string
  /** Kind of the last sync operation on this source, if any */
  lastSyncOperation?: 'import' | 'export';
  createdAt: string;
  updatedAt: string;
  config: SourceConfig;
  needsReauth: boolean;
  errorMessage?: string;
}

/**
 * Response for source configuration
 */
export interface SourceConfigResponse {
  driveEnabled: boolean;
  supportedTypes: SourceType[];
}

/**
 * Response for listing all account sources
 */
export interface AccountSourceListResponse {
  sources: AccountSource[];
}

/**
 * Request to create a new account source
 */
export interface AccountSourceCreateRequest {
  sourceId: string;
  type: SourceType;
  name: string;
  config?: SourceConfig;
}

/**
 * Response for a single account source (list/read operations)
 */
export interface AccountSourceResponse {
  source: AccountSource;
}

/**
 * Response for creating an account source
 * Backend returns the source object directly with optional oauthUrl field
 */
export interface AccountSourceConnectResponse extends AccountSource {
  oauthUrl?: string;
}

/**
 * Request to update an account source
 */
export interface AccountSourceUpdateRequest {
  name?: string;
  config?: SourceConfig;
}

/**
 * Response for sync status
 */
export interface SyncStatusResponse {
  status: SourceSyncStatus;
  lastSyncedAt?: string;
  errorMessage?: string;
}

/**
 * Recipe Source from the backend (account-specific)
 */
export interface RecipeSource {
  id: string;
  name: string;
  connected: boolean;
  /** Account ID that owns this source */
  accId: string;
}

/**
 * Response for listing all sources for an account
 */
export interface AccountSourcesResponse {
  sources: Record<string, RecipeSource>;
}

// ============================================================================
// Request Parameters
// ============================================================================

export interface RecipeSearchParams {
  name?: string;
  description?: string;
}

export interface RecipePictureParams {
  recipeId: string;
  pictureId: string;
}
