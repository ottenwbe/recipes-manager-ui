import { useAuth } from '../context/AuthContext';
import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import CodeIcon from '@mui/icons-material/Code';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';

/**
 * AuthStatusIndicator - Visual indicator of authentication status
 *
 * Shows a small Chip with an icon + label for the current auth state.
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

  const signedIn = isKeycloakEnabled() && isAuthenticated();
  const devMode = !isKeycloakEnabled();

  const getStatusText = () => {
    if (loading) {
      return 'Loading...';
    }
    if (devMode) {
      return 'Dev Mode';
    }
    return signedIn ? 'Signed in' : 'Signed out';
  };

  const getIcon = () => {
    if (loading) {
      return <HourglassEmptyIcon />;
    }
    if (devMode) {
      return <CodeIcon />;
    }
    return signedIn ? <LogoutIcon /> : <LoginIcon />;
  };

  const statusText = getStatusText();
  const tooltipText = tooltip || statusText;

  return (
    <Tooltip title={tooltipText}>
      <Chip
        icon={getIcon()}
        label={statusText}
        size="small"
        variant={signedIn ? 'filled' : 'outlined'}
        color={signedIn ? 'success' : devMode ? 'default' : 'warning'}
        sx={{
          fontWeight: 500,
          '& .MuiChip-icon': { fontSize: 16 },
        }}
      />
    </Tooltip>
  );
}

export default AuthStatusIndicator;
