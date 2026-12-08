import { useState } from 'react';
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
import { SourceType } from '../../api/types';

interface ConnectSourceDialogProps {
  open: boolean;
  onClose: () => void;
  onConnect: (type: SourceType, name: string) => void;
  loading?: boolean;
}

const SOURCE_TYPES: { value: SourceType; label: string; description: string }[] = [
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
 */
export function ConnectSourceDialog({ 
  open, 
  onClose, 
  onConnect, 
  loading = false 
}: ConnectSourceDialogProps) {
  const [selectedType, setSelectedType] = useState<SourceType>('google-drive');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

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
    setSelectedType('google-drive');
    onClose();
  };

  const selectedSource = SOURCE_TYPES.find(st => st.value === selectedType);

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
              {SOURCE_TYPES.map((source) => (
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
