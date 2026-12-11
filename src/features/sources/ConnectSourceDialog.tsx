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
import CircularProgress from '@mui/material/CircularProgress';
import { SourceType, SourceConfigResponse } from '../../api/types';
import { getSourceConfig } from '../../api/sources';

interface ConnectSourceDialogProps {
  open: boolean;
  onClose: () => void;
  onConnect: (type: SourceType, name: string) => void;
  loading?: boolean;
  availableTypes?: SourceType[];
}

interface SourceTypeInfo {
  value: SourceType;
  label: string;
  description: string;
}

const ALL_SOURCE_TYPES: Record<SourceType, SourceTypeInfo> = {
  'google-drive': {
    value: 'google-drive',
    label: 'Google Drive',
    description: 'Connect to your Google Drive account'
  },
  'local': {
    value: 'local',
    label: 'Local Files',
    description: 'Upload files from your local device'
  }
};

/**
 * ConnectSourceDialog - Modal for connecting new account sources
 * 
 * Allows users to select a source type and provide a name for their source connection.
 * Initiates the OAuth flow or direct connection based on the selected type.
 * Dynamically fetches available source types from the backend if not provided.
 */
export function ConnectSourceDialog({ 
  open, 
  onClose, 
  onConnect, 
  loading = false,
  availableTypes
}: ConnectSourceDialogProps) {
  const [selectedType, setSelectedType] = useState<SourceType | ''>('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sourceTypes, setSourceTypes] = useState<SourceTypeInfo[]>([]);
  const [isLoadingTypes, setIsLoadingTypes] = useState(false);

  // Fetch available source types from backend if not provided
  useEffect(() => {
    if (open && availableTypes === undefined) {
      const fetchSourceTypes = async () => {
        setIsLoadingTypes(true);
        try {
          const config: SourceConfigResponse = await getSourceConfig();
          const enabledTypes = config.supportedTypes || [];
          const typesInfo = enabledTypes
            .filter(type => ALL_SOURCE_TYPES[type as SourceType])
            .map(type => ALL_SOURCE_TYPES[type as SourceType]);
          setSourceTypes(typesInfo);
          
          // Set default selected type to first available, or empty
          if (typesInfo.length > 0) {
            setSelectedType(typesInfo[0].value);
          } else {
            setSelectedType('');
          }
        } catch (err) {
          console.error('Failed to fetch source types:', err);
          // Fallback to all types if API fails
          setSourceTypes(Object.values(ALL_SOURCE_TYPES));
          setSelectedType('google-drive');
        } finally {
          setIsLoadingTypes(false);
        }
      };
      fetchSourceTypes();
    } else if (open && availableTypes !== undefined) {
      // Use provided types
      const typesInfo = availableTypes
        .filter(type => ALL_SOURCE_TYPES[type])
        .map(type => ALL_SOURCE_TYPES[type]);
      setSourceTypes(typesInfo);
      if (typesInfo.length > 0) {
        setSelectedType(typesInfo[0].value);
      } else {
        setSelectedType('');
      }
    }
  }, [open, availableTypes]);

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
    setSelectedType('');
    onClose();
  };

  const selectedSource = sourceTypes.find(st => st.value === selectedType);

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
              {isLoadingTypes ? (
                <MenuItem disabled>
                  <CircularProgress size={20} />
                </MenuItem>
              ) : sourceTypes.length === 0 ? (
                <MenuItem disabled>No source types available</MenuItem>
              ) : (
                sourceTypes.map((source) => (
                  <MenuItem key={source.value} value={source.value}>
                    {source.label}
                  </MenuItem>
                ))
              )}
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
