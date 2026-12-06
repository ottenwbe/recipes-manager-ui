import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Typography,
  CircularProgress,
} from '@mui/material';

interface DeleteAccountDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  error?: string;
}

export function DeleteAccountDialog({
  open,
  onClose,
  onConfirm,
  loading,
  error,
}: DeleteAccountDialogProps) {
  const [confirmationText, setConfirmationText] = useState('');
  
  const handleConfirm = () => {
    if (confirmationText !== 'DELETE') {
      // Error is handled by parent component
      return;
    }
    onConfirm();
  };
  
  const isConfirmDisabled = confirmationText !== 'DELETE' || loading;
  
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle color="error">Delete Account</DialogTitle>
      <DialogContent>
        <Typography variant="body1" gutterBottom>
          This will permanently delete your account and all your recipes.
        </Typography>
        <Typography variant="body1" gutterBottom color="error">
          This action cannot be undone.
        </Typography>
        <TextField
          label="Type 'DELETE' to confirm"
          value={confirmationText}
          onChange={(e) => {
            setConfirmationText(e.target.value);
          }}
          fullWidth
          sx={{ mt: 2 }}
          disabled={loading}
          error={!!error}
          helperText={error}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleConfirm}
          color="error"
          disabled={isConfirmDisabled}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {loading ? 'Deleting...' : 'Delete Account'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
