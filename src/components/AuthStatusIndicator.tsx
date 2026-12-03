import { useAuth } from '../context/AuthContext';
import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';



/**
 * AuthStatusIndicator - Visual indicator of authentication status
 * 
 * Shows a Chip with the current authentication status.
 * Useful for displaying auth state in headers or status bars.
 */
interface AuthStatusIndicatorProps {
  /** Whether to show the Chip */
  showChip?: boolean;
  /** Custom tooltip text */
  tooltip?: string;
}

export function AuthStatusIndicator({ showChip = true, tooltip }: AuthStatusIndicatorProps) {
  const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();

  if (!showChip) {
    return null;
  }

  const getStatusText = () => {
    if (loading) {
      return 'Loading...';
    }
    if (!isKeycloakEnabled()) {
      return 'Dev Mode';
    }
    return isAuthenticated() ? 'Logged In' : 'Not Logged In';
  };

  const statusText = getStatusText();
  const tooltipText = tooltip || statusText;

  return (
    <Tooltip title={tooltipText}>
      <Chip
        label={statusText}
        color={isAuthenticated() && isKeycloakEnabled() ? 'success' : 'default'}
        variant={isAuthenticated() && isKeycloakEnabled() ? 'filled' : 'outlined'}
        size="small"
      />
    </Tooltip>
  );
}

export default AuthStatusIndicator;
