import { useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import type { AccountSource } from '../../api/types';

interface DeleteSourceDialogProps {
  /** The source targeted for deletion (null closes the dialog) */
  source: AccountSource | null;
  open: boolean;
  /** True while the deletion request is in flight */
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * DeleteSourceDialog - confirmation dialog for deleting an account source.
 *
 * Google Drive sources only lose their connection (re-authentication is
 * needed to connect again). Local sources delete their folder on the server
 * including all exported recipe files — permanently — so the user must type
 * DELETE to confirm.
 */
export function DeleteSourceDialog({ source, open, loading, onConfirm, onClose }: DeleteSourceDialogProps) {
  const [confirmationText, setConfirmationText] = useState('');

  // Reset the confirmation input whenever the dialog (re)opens
  useEffect(() => {
    if (open) {
      setConfirmationText('');
    }
  }, [open, source]);

  if (!source) {
    return null;
  }

  const isLocal = source.type === 'local';
  // Local sources are destructive (folder + contents are removed) and
  // therefore require typing DELETE; other sources only need a plain confirm
  const confirmDisabled = loading || (isLocal && confirmationText !== 'DELETE');

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isLocal ? 'Delete Local Source' : 'Disconnect Source'}</DialogTitle>
      <DialogContent>
        {isLocal ? (
          <LocalSourceDeleteBody
            name={source.name}
            confirmationText={confirmationText}
            onConfirmationTextChange={setConfirmationText}
            disabled={loading}
          />
        ) : (
          <Typography>
            Are you sure you want to disconnect this source? You will need to re-authenticate
            to connect it again in the future.
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button onClick={onConfirm} color="error" variant="contained" disabled={confirmDisabled}>
          {loading ? 'Deleting...' : isLocal ? 'Delete Source' : 'Disconnect'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

interface LocalSourceDeleteBodyProps {
  name: string;
  confirmationText: string;
  onConfirmationTextChange: (value: string) => void;
  disabled: boolean;
}

/**
 * LocalSourceDeleteBody - the destructive warning and type-to-confirm input
 * shown when deleting a local source. Private to DeleteSourceDialog.
 */
function LocalSourceDeleteBody({ name, confirmationText, onConfirmationTextChange, disabled }: LocalSourceDeleteBodyProps) {
  return (
    <>
      <Typography
        data-testid="local-delete-warning"
        sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 2 }}
      >
        <WarningIcon color="warning" />
        <span>
          Deleting &ldquo;{name}&rdquo; will <strong>permanently delete its folder on
          the server</strong>, including all exported recipe files. This action cannot be
          undone.
        </span>
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Recipes already imported into your library are kept. Type DELETE to confirm.
      </Typography>
      <TextField
        label="Type 'DELETE' to confirm"
        value={confirmationText}
        onChange={(e) => onConfirmationTextChange(e.target.value)}
        fullWidth
        autoFocus
        disabled={disabled}
      />
    </>
  );
}

export default DeleteSourceDialog;
