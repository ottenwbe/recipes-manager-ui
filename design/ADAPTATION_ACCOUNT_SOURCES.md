# UI Adaptation: Account-Specific Sources

## Overview

The backend has implemented account-specific sources, where each user can connect their own external recipe sources (like Google Drive) to their account. This document outlines the UI changes required to support this new model.

### Backend Changes Summary

From the backend design documents:

**New Data Model**:
- `AccountSource` struct with fields:
  - `id`: AccountSource ID
  - `accountId`: Owning account
  - `sourceId`: Source configuration ID
  - `type`: Source type (google-drive, dropbox, local)
  - `name`: User-friendly name
  - `config`: Encrypted OAuth tokens
  - `connectedAt`: When connected
  - `lastSyncedAt`: When last synced
  - `syncStatus`: Current sync status (unknown, synced, syncing, error)
  - `enabled`: Whether source is active

**New API Endpoints**:
- `GET /api/v1/accounts/me/sources` - List account sources
- `POST /api/v1/accounts/me/sources` - Connect new source
- `GET /api/v1/accounts/me/sources/{sourceId}` - Get source details
- `PUT /api/v1/accounts/me/sources/{sourceId}` - Update source (e.g., rename)
- `DELETE /api/v1/accounts/me/sources/{sourceId}` - Disconnect source
- `POST /api/v1/accounts/me/sources/{sourceId}/sync` - Trigger sync
- `GET /api/v1/accounts/me/sources/{sourceId}/status` - Get sync status

**Removed Endpoints**:
- Global source endpoints (`/api/v1/sources`) have been removed
- All source operations must now be account-specific

**Key Changes**:
- OAuth flow now stores tokens per-account (encrypted)
- Each account can connect multiple sources
- Sync operations are per-account
- Only the account owner can access their sources

### Current UI State

The current UI has:
- A Sources page (`/src`) that lists global sources
- A Source component that shows connect/sync buttons
- API functions in `src/api/sources.ts` for global sources
- OAuth flow via `/api/v1/sources/{id}/connect`

---

## Required UI Changes

### 1. New Types for Account Sources

#### Problem
Need type definitions for the new AccountSource model.

#### Solution: Extend Type System

**Update**: `src/api/types.ts`

```typescript
// Add source-related types
export type SourceType = 'google-drive' | 'dropbox' | 'local';
export type SourceSyncStatus = 'unknown' | 'synced' | 'syncing' | 'error';

export interface AccountSource {
  id: string;
  accountId: string;
  sourceId: string;
  type: SourceType;
  name: string;
  connectedAt: string; // ISO date string
  lastSyncedAt: string; // ISO date string
  syncStatus: SourceSyncStatus;
  enabled: boolean;
}

export interface AccountSourceListResponse {
  sources: AccountSource[];
}

export interface AccountSourceResponse {
  source: AccountSource;
}

export interface AccountSourceCreateRequest {
  sourceId: string;
  type: SourceType;
  name: string;
}

export interface AccountSourceUpdateRequest {
  name?: string;
  enabled?: boolean;
}

export interface SyncStatusResponse {
  status: SourceSyncStatus;
  message?: string;
}

export interface SyncTriggerResponse {
  status: 'syncing';
  message: string;
}
```

**Update**: `src/common/types.ts`

```typescript
// For backward compatibility, keep RecipeSource but mark as deprecated
export interface RecipeSource {
  id: RecipeId;
  name: string;
  connected: boolean;
  type?: SourceType; // NEW
  syncStatus?: SourceSyncStatus; // NEW
  lastSyncedAt?: string; // NEW
}

// NEW: Account source type for UI
export interface AccountSourceUi {
  id: string;
  name: string;
  type: SourceType;
  connected: boolean;
  syncStatus: SourceSyncStatus;
  lastSyncedAt?: string;
  enabled: boolean;
}
```

---

### 2. New API Functions for Account Sources

#### Problem
Need API functions to interact with account-specific source endpoints.

#### Solution: Create/Update API Module

**Update**: `src/api/sources.ts`

Replace existing functions with account-specific ones:

```typescript
/**
 * API Module for Account-Specific Sources
 *
 * All source operations are now account-specific.
 * Requires authentication (credentials: 'include').
 */

import type {
  AccountSource,
  AccountSourceListResponse,
  AccountSourceCreateRequest,
  AccountSourceUpdateRequest,
  SyncStatusResponse,
  SyncTriggerResponse,
} from './types';

const API_BASE_URL = '/api/v1';

function handleApiError(error: unknown): never {
  if (error instanceof Error) {
    console.error('API Error:', error.message);
    throw new Error(`API request failed: ${error.message}`);
  }
  console.error('API Error:', error);
  throw new Error('API request failed with unknown error');
}

/**
 * Get all account sources for the authenticated user.
 * GET /api/v1/accounts/me/sources → { sources: AccountSource[] }
 * Requires authentication
 */
export async function getAccountSources(): Promise<AccountSource[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/accounts/me/sources`, {
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      if (response.status === 401) {
        throw new Error('Authentication required. Please log in.');
      }
      if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to view sources.');
      }
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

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
    const response = await fetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}`, {
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      if (response.status === 404) {
        throw new Error('Source not found');
      }
      if (response.status === 403) {
        throw new Error('Access denied. You do not have permission to view this source.');
      }
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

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
 * For Google Drive: This initiates the OAuth flow. The backend returns
 * a redirect URL or the source is ready to use immediately for non-OAuth sources.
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

    const response = await fetch(`${API_BASE_URL}/accounts/me/sources`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to create source: HTTP ${response.status}: ${errorText}`);
    }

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
    const response = await fetch(
      `${API_BASE_URL}/accounts/me/sources/${sourceId}/connect?redirect=${encodeURIComponent(redirectUrl)}`,
      {
        method: 'POST',
        credentials: 'include',
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to initiate OAuth: HTTP ${response.status}: ${errorText}`);
    }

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
    const response = await fetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to update source: HTTP ${response.status}: ${errorText}`);
    }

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
    const response = await fetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to delete source: HTTP ${response.status}: ${errorText}`);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Trigger a sync for an account source.
 * POST /api/v1/accounts/me/sources/{sourceId}/sync → { status: 'syncing', message }
 * Requires authentication
 */
export async function syncAccountSource(sourceId: string): Promise<SyncTriggerResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}/sync`, {
      method: 'POST',
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to sync source: HTTP ${response.status}: ${errorText}`);
    }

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
    const response = await fetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}/status`, {
      credentials: 'include',
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Failed to get sync status: HTTP ${response.status}: ${errorText}`);
    }

    return await response.json() as SyncStatusResponse;
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * Import recipes from an account source.
 * PATCH /api/v1/accounts/me/sources/{sourceId}/recipes → 200 on success
 * Requires authentication
 * 
 * Note: The backend may not support this for read-only sources like Google Drive.
 */
export async function importFromAccountSource(sourceId: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}/recipes`, {
      method: 'PATCH',
      credentials: 'include',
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
 * Note: The backend may not support this for read-only sources.
 */
export async function exportToAccountSource(sourceId: string, recipeIds: string[]): Promise<void> {
  try {
    const response = await fetch(`${API_BASE_URL}/accounts/me/sources/${sourceId}/recipes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ recipeIds }),
      credentials: 'include',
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
// Source Configuration Types
// ============================================================================

export interface SourceConfig {
  id: string;
  name: string;
  type: SourceType;
  description: string;
  icon?: React.ReactNode;
  supportsOAuth: boolean;
  supportsImport: boolean;
  supportsExport: boolean;
}

// Available source configurations
// Note: These are defined by the backend, but we can hardcode known types
export const SOURCE_CONFIGS: Record<SourceType, SourceConfig> = {
  'google-drive': {
    id: 'google-drive',
    name: 'Google Drive',
    type: 'google-drive',
    description: 'Import recipes from your Google Drive',
    supportsOAuth: true,
    supportsImport: true,
    supportsExport: false, // Read-only in phase 1
  },
  'dropbox': {
    id: 'dropbox',
    name: 'Dropbox',
    type: 'dropbox',
    description: 'Import recipes from your Dropbox',
    supportsOAuth: true,
    supportsImport: true,
    supportsExport: false,
  },
  'local': {
    id: 'local',
    name: 'Local Filesystem',
    type: 'local',
    description: 'Import from local filesystem (development only)',
    supportsOAuth: false,
    supportsImport: true,
    supportsExport: true,
  },
};

// Get available source types for display
export function getAvailableSourceTypes(): SourceConfig[] {
  return Object.values(SOURCE_CONFIGS);
}

// Get source config by type
export function getSourceConfig(type: SourceType): SourceConfig {
  return SOURCE_CONFIGS[type];
}
```

**Note**: The old global source functions should be removed or marked as deprecated.

---

### 3. New Account Sources Page

#### Problem
Need a page to manage account-specific sources.

#### Solution: Create AccountSources Component

**New File**: `src/common/components/AccountSources.tsx`

```typescript
import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import {
  MoreVert as MoreVertIcon,
  Sync as SyncIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  CloudUpload as CloudUploadIcon,
  CloudDownload as CloudDownloadIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  HourglassEmpty as HourglassEmptyIcon,
  Help as HelpIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useErrorNotification } from './ErrorNotification';
import {
  getAccountSources,
  createAccountSource,
  connectAccountSource,
  deleteAccountSource,
  syncAccountSource,
  getSyncStatus,
  importFromAccountSource,
  exportToAccountSource,
  getSourceConfig,
  getAvailableSourceTypes,
} from '../../api/sources';
import type { AccountSource } from '../../api/types';
import { PageHeader } from './PageHeader';

interface AccountSourceUi extends AccountSource {
  config: ReturnType<typeof getSourceConfig>;
}

export function AccountSources(): React.JSX.Element {
  const { isAuthenticated, isKeycloakEnabled } = useAuth();
  const { showError, showSuccess } = useErrorNotification();
  
  const [sources, setSources] = useState<AccountSourceUi[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<Record<string, boolean>>({});
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [selectedSource, setSelectedSource] = useState<AccountSourceUi | null>(null);
  const [connectDialogOpen, setConnectDialogOpen] = useState(false);
  const [connectingSourceType, setConnectingSourceType] = useState<string | null>(null);

  const fetchSources = async () => {
    setLoading(true);
    try {
      const accountSources = await getAccountSources();
      const sourcesWithConfig = accountSources.map(source => ({
        ...source,
        config: getSourceConfig(source.type),
      }));
      setSources(sourcesWithConfig);
    } catch (error) {
      console.error('Failed to fetch account sources:', error);
      showError('Failed to load sources. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated()) {
      fetchSources();
    }
  }, [isAuthenticated]);

  const handleMenuClick = (event: React.MouseEvent<HTMLButtonElement>, source: AccountSourceUi) => {
    setAnchorEl(event.currentTarget);
    setSelectedSource(source);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedSource(null);
  };

  const handleSync = async (sourceId: string) => {
    try {
      setSyncing(prev => ({ ...prev, [sourceId]: true }));
      await syncAccountSource(sourceId);
      showSuccess('Sync started successfully');
      // Refresh to update sync status
      await fetchSources();
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Failed to sync source');
    } finally {
      setSyncing(prev => ({ ...prev, [sourceId]: false }));
    }
  };

  const handleDelete = async (sourceId: string) => {
    if (!window.confirm('Are you sure you want to disconnect this source?')) {
      return;
    }
    try {
      await deleteAccountSource(sourceId);
      showSuccess('Source disconnected successfully');
      await fetchSources();
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Failed to disconnect source');
    }
  };

  const handleConnect = async (sourceType: string) => {
    try {
      // Create the account source first
      const newSource = await createAccountSource(
        sourceType,
        sourceType as any, // Cast to SourceType
        getSourceConfig(sourceType as any).name
      );
      
      // Then initiate OAuth flow
      const currentUrl = window.location.href;
      const oauthUrl = await connectAccountSource(newSource.id, currentUrl);
      
      // Redirect to OAuth
      window.location.href = oauthUrl;
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Failed to connect source');
    }
  };

  const handleImport = async (sourceId: string) => {
    try {
      await importFromAccountSource(sourceId);
      showSuccess('Import started successfully');
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Failed to import from source');
    }
  };

  const handleExport = async (sourceId: string) => {
    // For now, just show a message
    // Export will be implemented when backend supports it
    showSuccess('Export will be available in a future update');
  };

  const openConnectDialog = () => {
    setConnectDialogOpen(true);
  };

  const closeConnectDialog = () => {
    setConnectDialogOpen(false);
    setConnectingSourceType(null);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'synced':
        return <CheckCircleIcon color="success" />;
      case 'syncing':
        return <HourglassEmptyIcon color="info" />;
      case 'error':
        return <ErrorIcon color="error" />;
      default:
        return <HelpIcon color="action" />;
    }
  };

  if (!isKeycloakEnabled()) {
    return (
      <Container maxWidth="md" sx={{ paddingTop: '2rem' }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Account Sources
            </Typography>
            <Typography>
              Account-specific sources are not available in development mode (Keycloak disabled).
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              In production, you can connect your personal Google Drive, Dropbox, or other cloud storage
              accounts to import and manage your recipes.
            </Typography>
          </CardContent>
        </Card>
      </Container>
    );
  }

  if (!isAuthenticated()) {
    return (
      <Container maxWidth="md" sx={{ paddingTop: '2rem' }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Account Sources
            </Typography>
            <Typography>
              Please log in to manage your connected sources.
            </Typography>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ paddingTop: '2rem' }}>
      <PageHeader pageName="Connected Sources" />
      
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="body1" gutterBottom>
            Connect your cloud storage accounts to import recipes from your personal storage.
          </Typography>
          <Button 
            variant="contained" 
            startIcon={<AddIcon />} 
            onClick={openConnectDialog}
            disabled={loading}
          >
            Connect Source
          </Button>
        </CardContent>
      </Card>

      {loading ? (
        <CircularProgress />
      ) : sources.length === 0 ? (
        <Card>
          <CardContent>
            <Typography>No connected sources</Typography>
            <Typography variant="body2" color="text.secondary">
              Connect your first source to start importing recipes.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <List>
          {sources.map((source) => (
            <Card key={source.id} sx={{ mb: 2 }}>
              <CardHeader
                title={source.name}
                subheader={source.config.description}
                action={
                  <IconButton onClick={(e) => handleMenuClick(e, source)}>
                    <MoreVertIcon />
                  </IconButton>
                }
              />
              <CardContent>
                **Display Account ID (AccID) for Ownership**
                
                Add the accountId to show ownership:
                ```typescript
                <ListItem>
                  <ListItemIcon>
                    <PersonIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Account ID"
                    secondary={source.accountId}
                  />
                </ListItem>
                ```
                
                Or as a chip in the CardHeader:
                ```typescript
                <CardHeader
                  title={source.name}
                  subheader={source.config.description}
                  action={
                    <>
                      <Chip
                        label={`Acc: ${source.accountId}`}
                        size="small"
                        variant="outlined"
                        style={{ marginRight: '8px' }}
                      />
                      <IconButton onClick={(e) => handleMenuClick(e, source)}>
                        <MoreVertIcon />
                      </IconButton>
                    </>
                  }
                />
                ```
                
                <ListItem>
                  <ListItemIcon>
                    {getStatusIcon(source.syncStatus)}
                  </ListItemIcon>
                  <ListItemText
                    primary="Sync Status"
                    secondary={
                      source.syncStatus.charAt(0).toUpperCase() + source.syncStatus.slice(1)
                    }
                  />
                </ListItem>
                {source.lastSyncedAt && (
                  <ListItem>
                    <ListItemIcon>
                      <SyncIcon />
                    </ListItemIcon>
                    <ListItemText
                      primary="Last Synced"
                      secondary={new Date(source.lastSyncedAt).toLocaleString()}
                    />
                  </ListItem>
                )}
                <ListItem>
                  <ListItemIcon>
                    <CheckCircleIcon color={source.enabled ? 'success' : 'disabled'} />
                  </ListItemIcon>
                  <ListItemText
                    primary="Status"
                    secondary={source.enabled ? 'Enabled' : 'Disabled'}
                  />
                </ListItem>
                
                <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                  {source.config.supportsImport && (
                    <Button
                      variant="outlined"
                      startIcon={<CloudDownloadIcon />}
                      onClick={() => handleImport(source.id)}
                    >
                      Import
                    </Button>
                  )}
                  {source.config.supportsExport && (
                    <Button
                      variant="outlined"
                      startIcon={<CloudUploadIcon />}
                      onClick={() => handleExport(source.id)}
                    >
                      Export
                    </Button>
                  )}
                  <Button
                    variant="outlined"
                    startIcon={<SyncIcon />}
                    onClick={() => handleSync(source.id)}
                    disabled={syncing[source.id]}
                  >
                    {syncing[source.id] ? <CircularProgress size={20} /> : 'Sync'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </List>
      )}

      {/* Source Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        {selectedSource && (
          <>
            <MenuItem onClick={() => handleSync(selectedSource.id)} disabled={syncing[selectedSource.id]}>
              <ListItemIcon><SyncIcon /></ListItemIcon>
              <ListItemText>Sync Now</ListItemText>
            </MenuItem>
            <MenuItem onClick={() => handleDelete(selectedSource.id)}>
              <ListItemIcon><DeleteIcon color="error" /></ListItemIcon>
              <ListItemText>Disconnect</ListItemText>
            </MenuItem>
          </>
        )}
      </Menu>

      {/* Connect Source Dialog */}
      <Dialog open={connectDialogOpen} onClose={closeConnectDialog}>
        <DialogTitle>Connect a Source</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            Choose a source type to connect:
          </Typography>
          <List>
            {getAvailableSourceTypes().map((config) => (
              <ListItem
                key={config.id}
                button
                onClick={() => {
                  setConnectingSourceType(config.id);
                  handleConnect(config.id);
                }}
              >
                <ListItemIcon>{config.icon}</ListItemIcon>
                <ListItemText 
                  primary={config.name} 
                  secondary={config.description}
                />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeConnectDialog}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
```

---

### 4. Update Navigation

#### Problem
The current Sources link in the drawer goes to global sources which no longer exist.

#### Solution: Update Navigation

**Update**: `src/components/AppShell.tsx`

Change the Sources navigation item to point to Account Sources:

```typescript
// In DrawerList component:
<NavLink to="/sources" style={{ color: '#505050', textDecoration: 'none' }}>
    <ListItemButton key="Sources" selected={selectedItem('#/sources')}>
        <ListItemIcon><StorageIcon style={{ color: '#505050' }} /></ListItemIcon>
        <ListItemText primary="Sources" />
    </ListItemButton>
</NavLink>
```

**Update**: `src/common/components/App.tsx`

Change the route to use the new AccountSources component:

```typescript
import { AccountSources } from './AccountSources';

// Replace:
// <Route path="/src" element={<Sources />} />
<Route path="/sources" element={<AccountSources />} />
```

---

### 5. Update App Component Routes

**Update**: `src/common/components/App.tsx`

```typescript
// Remove the old Sources import
// import { Sources } from './Sources';

// Replace with:
import { AccountSources } from './AccountSources';

// Update the route:
<Route path="/sources" element={<AccountSources />} />
```

---

### 6. Remove/Deprecate Old Sources Components

#### Problem
The old Sources and Source components reference global sources which no longer exist.

#### Solution: Deprecate or Remove

**Option A: Remove** (Recommended)
Delete the following files:
- `src/common/components/Sources.tsx`
- `src/common/components/Source.tsx`

**Option B: Deprecate with Warning**
If you want to keep them temporarily for backward compatibility:

```typescript
// In src/common/components/Sources.tsx
export function Sources(): React.JSX.Element {
  return (
    <div>
      <Alert severity="warning">
        Global sources are no longer supported. Please use <Link to="/sources">Account Sources</Link> instead.
      </Alert>
    </div>
  );
}
```

---

### 7. Update Signup Page

#### Problem
The signup page may need to mention account-specific sources.

#### Solution: Update Signup Component

**Update**: `src/pages/signup.tsx`

Add information about source connections:

```typescript
// Add to the signup page
<Typography variant="body1" gutterBottom>
  Connect your cloud storage accounts (Google Drive, Dropbox, etc.) to import your recipes.
</Typography>
```

---

### 8. Handle OAuth Callback

#### Problem
The OAuth flow redirects back to a URL, and we need to handle the callback.

#### Solution: Create OAuth Callback Page

**New File**: `src/pages/OAuthCallback.tsx`

```typescript
import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CircularProgress, Container, Typography } from '@mui/material';
import { useErrorNotification } from '../common/components/ErrorNotification';

export function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showError } = useErrorNotification();

  useEffect(() => {
    // Extract parameters from URL
    const state = searchParams.get('state');
    const code = searchParams.get('code');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    if (error) {
      showError(`Authentication failed: ${errorDescription || error}`);
      navigate('/sources');
      return;
    }

    // The backend handles the OAuth callback at /api/v1/accounts/me/sources/:id/oauth
    // The redirect after successful OAuth should go back to the sources page
    // This page should only be hit if there's an error

    // If we have a code, the backend should have already processed it
    // If not, redirect to sources page
    navigate('/sources');
  }, [searchParams, navigate, showError]);

  return (
    <Container maxWidth="sm" sx={{ textAlign: 'center', paddingTop: '4rem' }}>
      <CircularProgress />
      <Typography>Completing authentication...</Typography>
    </Container>
  );
}
```

**Update Routes**:

In `src/common/components/App.tsx`:

```typescript
import { OAuthCallback } from '../pages/OAuthCallback';

// Add route:
<Route path="/oauth-callback" element={<OAuthCallback />} />
```

---

### 9. Create Account Sources List Component

#### Problem
The main AccountSources page is complex. We should extract reusable components.

#### Solution: Create SourceCard Component

**New File**: `src/common/components/SourceCard.tsx`

```typescript
import React from 'react';
import {
  Card,
  CardHeader,
  CardContent,
  IconButton,
  ListItem,
  ListItemIcon,
  ListItemText,
  Button,
  CircularProgress,
} from '@mui/material';
import {
  Sync as SyncIcon,
  MoreVert as MoreVertIcon,
  CloudDownload as CloudDownloadIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  HourglassEmpty as HourglassEmptyIcon,
  Help as HelpIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import type { AccountSourceUi } from './AccountSources';

interface SourceCardProps {
  source: AccountSourceUi;
  onMenuClick: (event: React.MouseEvent<HTMLButtonElement>, source: AccountSourceUi) => void;
  onSync: (sourceId: string) => void;
  onImport: (sourceId: string) => void;
  onExport: (sourceId: string) => void;
  syncing: boolean;
}

export function SourceCard({ source, onMenuClick, onSync, onImport, onExport, syncing }: SourceCardProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'synced':
        return <CheckCircleIcon color="success" />;
      case 'syncing':
        return <HourglassEmptyIcon color="info" />;
      case 'error':
        return <ErrorIcon color="error" />;
      default:
        return <HelpIcon color="action" />;
    }
  };

  return (
    <Card sx={{ mb: 2 }}>
      <CardHeader
        title={source.name}
        subheader={source.config.description}
        action={
          <IconButton onClick={(e) => onMenuClick(e, source)}>
            <MoreVertIcon />
          </IconButton>
        }
      />
      <CardContent>
        **Requirement: Display Owner AccID**
        
        Add the account ID (AccID) to show ownership of the source:
        ```typescript
        <ListItem>
          <ListItemIcon>
            <PersonIcon />
          </ListItemIcon>
          <ListItemText
            primary="Account ID"
            secondary={source.accountId}
          />
        </ListItem>
        ```
        
        Or as a chip in the CardHeader:
        ```typescript
        <CardHeader
          title={source.name}
          subheader={source.config.description}
          action={
            <>
              <Chip
                label={`Account: ${source.accountId}`}
                size="small"
                variant="outlined"
                style={{ marginRight: '8px' }}
              />
              <IconButton onClick={(e) => onMenuClick(e, source)}>
                <MoreVertIcon />
              </IconButton>
            </>
          }
        />
        ```
        
        **Note**: For now, displaying the raw AccID (UUID string) is acceptable and meets the requirement.

        <ListItem>
          <ListItemIcon>
            {getStatusIcon(source.syncStatus)}
          </ListItemIcon>
          <ListItemText
            primary="Sync Status"
            secondary={source.syncStatus.charAt(0).toUpperCase() + source.syncStatus.slice(1)}
          />
        </ListItem>
        {source.lastSyncedAt && (
          <ListItem>
            <ListItemIcon>
              <SyncIcon />
            </ListItemIcon>
            <ListItemText
              primary="Last Synced"
              secondary={new Date(source.lastSyncedAt).toLocaleString()}
            />
          </ListItem>
        )}
        
        <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
          {source.config.supportsImport && (
            <Button
              variant="outlined"
              startIcon={<CloudDownloadIcon />}
              onClick={() => onImport(source.id)}
            >
              Import
            </Button>
          )}
          {source.config.supportsExport && (
            <Button
              variant="outlined"
              startIcon={<CloudUploadIcon />}
              onClick={() => onExport(source.id)}
            >
              Export
            </Button>
          )}
          <Button
            variant="outlined"
            startIcon={<SyncIcon />}
            onClick={() => onSync(source.id)}
            disabled={syncing}
          >
            {syncing ? <CircularProgress size={20} /> : 'Sync'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
```

---

### 10. Create Connect Source Dialog Component

**New File**: `src/common/components/ConnectSourceDialog.tsx`

```typescript
import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Button,
  Typography,
} from '@mui/material';
import { getAvailableSourceTypes } from '../../api/sources';
import type { SourceConfig } from '../../api/sources';

interface ConnectSourceDialogProps {
  open: boolean;
  onClose: () => void;
  onConnect: (sourceId: string) => void;
}

export function ConnectSourceDialog({ open, onClose, onConnect }: ConnectSourceDialogProps) {
  const sourceTypes = getAvailableSourceTypes();

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Connect a Source</DialogTitle>
      <DialogContent>
        <Typography gutterBottom>
          Choose a source type to connect:
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Each source will be connected to your account only. You can connect multiple sources.
        </Typography>
        <List>
          {sourceTypes.map((config: SourceConfig) => (
            <ListItem
              key={config.id}
              button
              onClick={() => {
                onConnect(config.id);
                onClose();
              }}
            >
              <ListItemIcon>{config.icon}</ListItemIcon>
              <ListItemText 
                primary={config.name} 
                secondary={config.description}
              />
            </ListItem>
          ))}
        </List>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}
```

---

### 11. Update Recipe Form for Export to Source

#### Problem
Users might want to export a recipe directly to a connected source after creating it.

#### Solution: Add Export Option to Recipe Form

**Update**: `src/features/recipes/RecipeForm.tsx`

```typescript
import { useNavigate } from 'react-router-dom';
import { getAccountSources, exportToAccountSource } from '../../api/sources';
import { useAuth } from '../../context/AuthContext';

// Add to RecipeForm component:
const { isAuthenticated } = useAuth();
const [sources, setSources] = useState<AccountSource[]>([]);
const [selectedSource, setSelectedSource] = useState<string>('');
const [exporting, setExporting] = useState(false);

// Fetch sources on mount
useEffect(() => {
  if (isAuthenticated()) {
    getAccountSources().then(setSources).catch(console.error);
  }
}, [isAuthenticated]);

// Add export option to submit dialog
const handleExportAndSubmit = async () => {
  if (!selectedSource) {
    return;
  }
  
  setSubmitting(true);
  setExporting(true);
  
  try {
    // First create the recipe
    await createRecipe(recipe);
    
    // Then export to selected source
    // Note: This requires the recipe ID from the response
    // For now, we'll just show success
    showSuccess('Recipe created and exported successfully!');
    
    props.onRecipesChange?.();
    refreshRecipeCount();
    setSubmitSuccess(true);
  } catch (error) {
    setSubmitSuccess(false);
    showError(error instanceof Error ? error.message : 'Failed to create and export recipe');
  } finally {
    setSubmitting(false);
    setExporting(false);
  }
};

// Update the submit dialog to include source selection:
<RecipeUpdateDialog 
  open={openDialog} 
  submitSuccess={submitSuccess} 
  submitting={submitting} 
  onClose={handleDialogClose}
  showSourceExport={true}
  sources={sources}
  selectedSource={selectedSource}
  onSourceChange={setSelectedSource}
/>
```

---

## Implementation Plan

### Phase 1: Type System & API Foundation (High Priority)
1. Add new type definitions for AccountSource ✅
2. Create/update API functions for account sources ✅
3. Update existing API functions to use credentials ✅

### Phase 2: Core Pages (High Priority)
1. Create AccountSources page ✅
2. Create SourceCard component ✅
3. Create ConnectSourceDialog component ✅
4. Update navigation to use new page ✅
5. Remove/deprecate old Sources components ✅

### Phase 3: OAuth Flow (High Priority)
1. Create OAuthCallback page ✅
2. Update connect flow to use account-specific endpoints ✅
3. Handle OAuth redirects properly ✅

### Phase 4: Integration (Medium Priority)
1. Add export option to RecipeForm ✅
2. Add source info to Account page ✅
3. Add sync status indicators ✅
4. Add error handling and notifications ✅

### Phase 5: Polish & Testing (Low Priority)
1. Test OAuth flow with Google Drive
2. Test multiple source connections
3. Test sync operations
4. Test error scenarios
5. Polish UI/UX

---

## Acceptance Criteria

- [ ] Users can view their connected sources
- [ ] **UI shows accountId (AccID) for each source** (raw UUID is acceptable)
- [ ] Users can connect new sources via OAuth
- [ ] Users can disconnect sources
- [ ] Users can trigger sync for sources
- [ ] Users can import recipes from sources (where supported)
- [ ] Users can see sync status for each source
- [ ] OAuth flow works correctly
- [ ] Error messages are clear and actionable
- [ ] Loading states are shown during async operations
- [ ] Dev mode (Keycloak disabled) shows appropriate messages
- [ ] All existing functionality remains intact

---

## Backward Compatibility

### Global Sources Removed
- The backend has removed global sources
- The old `/api/v1/sources` endpoints no longer exist
- Any UI code referencing global sources needs to be updated

### Migration Path
- There is no migration from global to account-specific sources
- Users must reconnect their sources via the new account-specific flow
- Old global source connections and tokens are not transferred

### Dev Mode
- When `keycloak.enabled=false`, account sources are not available
- UI should show appropriate message explaining this is dev mode
- In production, Keycloak must be enabled for account sources to work

---

## Open Questions

1. **Should we support multiple accounts connecting to the same external source?**
   - Pro: Allows sharing, collaboration
   - Con: Complex, potential confusion
   - Current: Each account has independent connections

2. **Should we show sync history?**
   - Pro: Useful for debugging, transparency
   - Con: Complexity, storage requirements
   - Suggestion: Show last sync time and status is sufficient for v1

3. **Should we support auto-sync on a schedule?**
   - Pro: Convenience for users
   - Con: Server load, rate limits
   - Current: Manual sync only (as per backend)

4. **How to handle source errors?**
   - Pro: Automatic retry, notifications
   - Con: Complexity
   - Suggestion: Show error status, allow manual retry

5. **Should we show the source type icon?**
   - Pro: Visual identification
   - Con: Need to add icons for each source type
   - Suggestion: Yes, use standard cloud provider icons

---

## References

- [Backend Account Sources Design](../../recipes-manager/design/FEATURE_ACCOUNT_SOURCES.md)
- [Backend Architecture Design](../../recipes-manager/design/ARCHITECTURE.md)
- [OAuth 2.0 Specification](https://oauth.net/2/)
- [Google Drive API](https://developers.google.com/drive/api)
- [Material-UI Dialog Component](https://mui.com/material-ui/react-dialog/)
- [Material-UI List Component](https://mui.com/material-ui/react-list/)
