import { useState, useEffect } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import { SourceType } from '../../api/types';

interface ConnectSourceDialogProps {
  open: boolean;
  onClose: () => void;
  onConnect: (type: SourceType, name: string) => void;
  loading?: boolean;
  enabledSourceTypes?: SourceType[]; // List of enabled source types (e.g., from backend config)
}

// All available source types
const ALL_SOURCE_TYPES: { value: SourceType; label: string; description: string }[] = [
  {
    value: 'google-drive',
    label: 'Google Drive',
    description: 'Connect to your Google Drive account'
  },
  {
    value: 'dropbox',
    label: 'Dropbox',
    description: 'Connect to your Dropbox account'
  },
  {
    value: 'local',
    label: 'Local Files',
    description: 'Upload files from your local device'
  }
];

/**
 * ConnectSourceDialog - Modal for connecting new account sources
 * 
 * Allows users to select a source type and provide a name for their source connection.
 * Initiates the OAuth flow or direct connection based on the selected type.
 * Filters available source types based on backend configuration (e.g., drive.enabled).
 */
export function ConnectSourceDialog({ 
  open, 
  onClose, 
  onConnect, 
  loading = false,
  enabledSourceTypes
}: ConnectSourceDialogProps) {
  // Filter source types based on what's enabled
  const availableSourceTypes = enabledSourceTypes
    ? ALL_SOURCE_TYPES.filter(st => enabledSourceTypes.includes(st.value))
    : ALL_SOURCE_TYPES;

  // Determine default selected type - use first available, or google-drive if available
  const defaultType = availableSourceTypes.length > 0 
    ? availableSourceTypes[0].value 
    : 'google-drive';

  const [selectedType, setSelectedType] = useState<SourceType>(defaultType);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Reset selected type when available types change
  useEffect(() => {
    if (availableSourceTypes.length > 0 && !availableSourceTypes.some(st => st.value === selectedType)) {
      setSelectedType(availableSourceTypes[0].value);
    }
  }, [availableSourceTypes, selectedType]);

  const handleConnect = () => {
    if (!name.trim()) {
      setError('Please enter a name for your source');
      return;
    }
    
    if (!selectedType) {
      setError('Please select a source type');
      return;
    }

    setError(null);
    onConnect(selectedType, name.trim());
  };

  const handleClose = () => {
    setError(null);
    setName('');
    setSelectedType(defaultType);
    onClose();
  };

  const selectedSource = ALL_SOURCE_TYPES.find(st => st.value === selectedType);

  // Don't show the form if no source types are available
  if (availableSourceTypes.length === 0) {
    return (
      <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
        <DialogTitle>Connect New Source</DialogTitle>
        <DialogContent dividers>
          <Alert severity="info" sx={{ mt: 2 }}>
            No source types are currently enabled. Please contact the administrator.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle>Connect New Source</DialogTitle>
      <DialogContent dividers>
        <Box sx={{ pt: 2 }}>
          <FormControl fullWidth margin="dense">
            <InputLabel id="source-type-label">Source Type</InputLabel>
            <Select
              labelId="source-type-label"
              label="Source Type"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as SourceType)}
            >
              {availableSourceTypes.map((source) => (
                <MenuItem key={source.value} value={source.value}>
                  {source.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedSource && (
            <Box sx={{ my: 1, typography: 'body2', color: 'text.secondary' }}>
              {selectedSource.description}
            </Box>
          )}

          <TextField
            fullWidth
            margin="dense"
            label="Source Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Google Drive"
            helperText="Give your source a name to identify it later"
            error={!!error}
          />

          {error && (
            <Box sx={{ color: 'error.main', typography: 'caption', mt: 1 }}>
              {error}
            </Box>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Cancel
        </Button>
        <Button 
          onClick={handleConnect} 
          variant="contained" 
          color="primary"
          disabled={loading || !name.trim()}
        >
          {loading ? 'Connecting...' : 'Connect'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default ConnectSourceDialog;
