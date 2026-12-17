import { useContext, useEffect, useState } from 'react';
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
import { TextContext } from '@context/TextContext';
import { textFromContext } from '@context/TextContextProvider';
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
 *
 * All user-visible strings come from the TextContext (public/strings.json),
 * which the TextContextProvider can replace at runtime with translations.
 */
export function DeleteSourceDialog({ source, open, loading, onConfirm, onClose }: DeleteSourceDialogProps) {
  const texts = useContext(TextContext);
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

  const actionLabel = loading
    ? textFromContext(texts, 'deleteSourceActionInProgress')
    : isLocal
      ? textFromContext(texts, 'deleteSourceActionDelete')
      : textFromContext(texts, 'deleteSourceActionDisconnect');

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {textFromContext(texts, isLocal ? 'deleteSourceTitleLocal' : 'deleteSourceTitleDrive')}
      </DialogTitle>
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
            {textFromContext(texts, 'disconnectSourceQuestion')}
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          {textFromContext(texts, 'deleteSourceCancel')}
        </Button>
        <Button onClick={onConfirm} color="error" variant="contained" disabled={confirmDisabled}>
          {actionLabel}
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
  const texts = useContext(TextContext);
  return (
    <>
      <Typography
        data-testid="local-delete-warning"
        sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 2 }}
      >
        <WarningIcon color="warning" />
        <span>
          {textFromContext(texts, 'deleteSourceWarning').replace('{name}', () => name)}
        </span>
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {textFromContext(texts, 'deleteSourceHint')}
      </Typography>
      <TextField
        label={textFromContext(texts, 'deleteSourceConfirmationLabel')}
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
