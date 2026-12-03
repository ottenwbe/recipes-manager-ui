import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Button,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { Sync as SyncIcon, Delete as DeleteIcon, Add as AddIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import {
  getAccountSources,
  getAvailableSources,
  connectSource,
  syncSource,
  disconnectSource,
} from '../api/sources';
import type { RecipeSource } from '../common/types';

/**
 * AccountSourcesPage - Manage account-specific recipe sources
 * 
 * This page allows users to:
 * - View their connected sources with AccID
 * - Connect new sources via OAuth
 * - Sync existing sources
 * - Disconnect sources
 */
export function AccountSourcesPage() {
  const { isAuthenticated, isKeycloakEnabled } = useAuth();
  const [sources, setSources] = useState<Record<string, RecipeSource>>({});
  const [availableSources, setAvailableSources] = useState<Record<string, RecipeSource>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);

  const fetchSources = useCallback(async () => {
    if (!isAuthenticated()) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      // Fetch connected sources
      const connected = await getAccountSources();
      setSources(connected);
      
      // Fetch available source types
      const available = await getAvailableSources();
      setAvailableSources(available);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sources');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchSources();
  }, [fetchSources]);

  const handleSync = async (sourceId: string) => {
    try {
      setSyncing(sourceId);
      await syncSource(sourceId);
      // Refresh after sync
      await fetchSources();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync source');
    } finally {
      setSyncing(null);
    }
  };

  const handleConnect = async (sourceId: string) => {
    try {
      setConnecting(sourceId);
      // Get the OAuth URL and redirect to it
      const oauthUrl = await connectSource(sourceId, window.location.origin + '/oauth-callback');
      window.location.href = oauthUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initiate connection');
    } finally {
      setConnecting(null);
    }
  };

  const handleDisconnectClick = (sourceId: string) => {
    setSelectedSourceId(sourceId);
    setDialogOpen(true);
  };

  const handleDisconnectConfirm = async () => {
    if (!selectedSourceId) return;

    try {
      setDisconnecting(selectedSourceId);
      setDialogOpen(false);
      await disconnectSource(selectedSourceId);
      await fetchSources();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disconnect source');
    } finally {
      setDisconnecting(null);
      setSelectedSourceId(null);
    }
  };

  const handleDisconnectCancel = () => {
    setDialogOpen(false);
    setSelectedSourceId(null);
  };

  // In dev mode, show a helpful message
  if (!isKeycloakEnabled()) {
    return (
      <Box sx={{ padding: 2 }}>
        <Alert severity="info">
          Authentication is disabled in development mode. Sources are not available.
        </Alert>
      </Box>
    );
  }

  // If not authenticated, redirect or show message
  if (!isAuthenticated()) {
    return (
      <Box sx={{ padding: 2 }}>
        <Alert severity="warning">
          Please log in to manage your recipe sources.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ padding: 2 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        My Recipe Sources
      </Typography>

      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", padding: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Connected Sources */}
          <Paper elevation={2} sx={{ mb: 3 }}>
            <Box sx={{ padding: 2 }}>
              <Typography variant="h6" component="h2" gutterBottom>
                Connected Sources ({Object.keys(sources).length})
              </Typography>
              
              {Object.keys(sources).length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No sources connected yet. Connect a source to start importing recipes.
                </Typography>
              ) : (
                <List dense>
                  {Object.entries(sources).map(([id, source]) => (
                    <ListItem key={id} divider>
                      <ListItemText
                        primary={source.name}
                        secondary={
                          <>
                            <Chip
                              label={source.connected ? 'Connected' : 'Disconnected'}
                              color={source.connected ? 'success' : 'default'}
                              size="small"
                              sx={{ mr: 1 }}
                            />
                            {source.accId && (
                              <Chip
                                label={`AccID: ${source.accId}`}
                                size="small"
                                variant="outlined"
                              />
                            )}
                          </>
                        }
                      />
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          onClick={() => handleSync(id)}
                          disabled={syncing === id}
                          title="Sync recipes"
                        >
                          {syncing === id ? <CircularProgress size={20} /> : <SyncIcon />}
                        </IconButton>
                        <IconButton
                          edge="end"
                          onClick={() => handleDisconnectClick(id)}
                          disabled={disconnecting === id}
                          title="Disconnect"
                          color="error"
                        >
                          {disconnecting === id ? <CircularProgress size={20} /> : <DeleteIcon />}
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Paper>

          {/* Available Sources */}
          <Paper elevation={2}>
            <Box sx={{ padding: 2 }}>
              <Typography variant="h6" component="h2" gutterBottom>
                Available Source Types ({Object.keys(availableSources).length})
              </Typography>
              
              {Object.keys(availableSources).length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No additional source types available.
                </Typography>
              ) : (
                <List dense>
                  {Object.entries(availableSources).map(([id, source]) => (
                    <ListItem key={id} divider>
                      <ListItemText primary={source.name} />
                      <ListItemSecondaryAction>
                        <Button
                          variant="outlined"
                          startIcon={<AddIcon />}
                          onClick={() => handleConnect(id)}
                          disabled={connecting === id || sources[id] !== undefined}
                          size="small"
                        >
                          {connecting === id ? <CircularProgress size={20} /> : 'Connect'}
                        </Button>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Paper>
        </>
      )}

      {/* Disconnect Confirmation Dialog */}
      <Dialog open={dialogOpen} onClose={handleDisconnectCancel}>
        <DialogTitle>Disconnect Source</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to disconnect this source? You will need to re-authenticate
            to connect it again in the future.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDisconnectCancel} disabled={disconnecting !== null}>
            Cancel
          </Button>
          <Button
            onClick={handleDisconnectConfirm}
            color="error"
            disabled={disconnecting !== null}
            variant="contained"
          >
            Disconnect
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default AccountSourcesPage;
