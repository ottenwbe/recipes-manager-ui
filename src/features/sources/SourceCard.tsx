
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import SyncIcon from '@mui/icons-material/Sync';
import DeleteIcon from '@mui/icons-material/Delete';
import CloudIcon from '@mui/icons-material/Cloud';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import CloudDownloadIcon from '@mui/icons-material/CloudDownload';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { AccountSource, SourceType, SourceSyncStatus } from '../../api/types';

interface SourceCardProps {
  source: AccountSource;
  onSync: (sourceId: string) => void;
  onDelete: (sourceId: string) => void;
  onConnect?: (sourceId: string) => void;
  onImport?: (sourceId: string) => void;
  onExport?: (sourceId: string) => void;
  showAccId?: boolean;
}

/**
 * SourceCard - Displays a single account source with actions
 * 
 * Shows source information including name, type, sync status, and owner account ID.
 * Provides actions for syncing, deleting, reconnecting, importing, and exporting.
 */
export function SourceCard({ 
  source, 
  onSync, 
  onDelete, 
  onConnect,
  onImport,
  onExport,
  showAccId = true 
}: SourceCardProps) {
  const getSourceIcon = (type: SourceType) => {
    switch (type) {
      case 'google-drive':
        return <CloudIcon color="primary" />;
      case 'dropbox':
        return <CloudIcon color="info" />;
      case 'local':
        return <CloudIcon />;
      default:
        return <CloudIcon />;
    }
  };

  const getStatusIcon = (status: SourceSyncStatus) => {
    switch (status) {
      case 'synced':
        return <CheckCircleIcon color="success" fontSize="small" />;
      case 'syncing':
        return <SyncIcon color="primary" fontSize="small" />;
      case 'error':
        return <ErrorIcon color="error" fontSize="small" />;
      case 'unknown':
      default:
        return <WarningIcon color="warning" fontSize="small" />;
    }
  };

  const getStatusText = (status: SourceSyncStatus) => {
    switch (status) {
      case 'synced':
        return 'Synced';
      case 'syncing':
        return 'Syncing...';
      case 'error':
        return 'Error';
      case 'unknown':
      default:
        return 'Unknown';
    }
  };

  const getStatusColor = (status: SourceSyncStatus) => {
    switch (status) {
      case 'synced':
        return 'success' as const;
      case 'syncing':
        return 'primary' as const;
      case 'error':
        return 'error' as const;
      case 'unknown':
      default:
        return 'default' as const;
    }
  };

  return (
    <Card variant="outlined">
      <CardHeader
        title={source.name}
        subheader={
          <>
            {source.type}
            {showAccId && source.accountId && (
              <>
                <br />
                <Chip 
                  label={`Account: ${source.accountId}`} 
                  size="small" 
                  variant="outlined"
                />
              </>
            )}
          </>
        }
        avatar={getSourceIcon(source.type)}
        action={
          <Tooltip title="Delete this source">
            <IconButton 
              aria-label="delete source" 
              onClick={() => onDelete(source.id)}
            >
              <DeleteIcon color="error" />
            </IconButton>
          </Tooltip>
        }
      />
      
      <CardContent>
        <Chip
          icon={getStatusIcon(source.syncStatus)}
          label={getStatusText(source.syncStatus)}
          color={getStatusColor(source.syncStatus)}
          size="small"
          variant="outlined"
        />
        {source.lastSyncedAt && (
          <Chip
            label={`Last synced: ${new Date(source.lastSyncedAt).toLocaleString()}`}
            size="small"
            variant="outlined"
            sx={{ mt: 1, ml: 1 }}
          />
        )}
        {source.config && (
          <Chip
            label={`${source.config.enabled ? 'Enabled' : 'Disabled'}`}
            color={source.config.enabled ? 'success' : 'default'}
            size="small"
            variant="outlined"
            sx={{ mt: 1, ml: 1 }}
          />
        )}
      </CardContent>

      <CardActions>
        {onImport && (
          <Tooltip title="Import recipes from this source">
            <IconButton 
              aria-label="import recipes" 
              onClick={() => onImport(source.id)}
              disabled={source.syncStatus === 'syncing'}
            >
              <CloudDownloadIcon />
            </IconButton>
          </Tooltip>
        )}
        {onExport && (
          <Tooltip title="Export recipes to this source">
            <IconButton 
              aria-label="export recipes" 
              onClick={() => onExport(source.id)}
              disabled={source.syncStatus === 'syncing'}
            >
              <CloudUploadIcon />
            </IconButton>
          </Tooltip>
        )}
        <Tooltip title="Sync now">
          <IconButton 
            aria-label="sync" 
            onClick={() => onSync(source.id)}
            disabled={source.syncStatus === 'syncing'}
          >
            <SyncIcon />
          </IconButton>
        </Tooltip>
        {onConnect && source.needsReauth && (
          <Tooltip title="Reconnect">
            <IconButton 
              aria-label="reconnect" 
              onClick={() => onConnect(source.id)}
            >
              <CloudIcon />
            </IconButton>
          </Tooltip>
        )}
      </CardActions>
    </Card>
  );
}

export default SourceCard;
