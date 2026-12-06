import AccountCircle from '@mui/icons-material/AccountCircle';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import { useCallback, useState, type MouseEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthMenuItem } from './AuthMenuItem';

/**
 * UserMenu - Header account control.
 *
 * The account icon opens a menu with account-related actions instead of
 * navigating directly to /account:
 *
 * - Signed in:  "My Account" (→ /account) and "Logout" (via useAuth().logout)
 * - Signed out: "Sign in" (via redirectToLogin), "My Account" hidden
 *
 * Design: design/FEATURE_USER_MENU.md
 */
export function UserMenu() {
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
    const navigate = useNavigate();
    const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();
    // Only treat as signed in once the status has loaded (dev mode counts as signed in)
    const signedIn = !loading && (!isKeycloakEnabled() || isAuthenticated());

    const handleOpen = useCallback((event: MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    }, []);

    const handleClose = useCallback(() => {
        setAnchorEl(null);
    }, []);

    const handleAccount = useCallback(() => {
        handleClose();
        navigate('/account');
    }, [handleClose, navigate]);

    return (
        <>
            <Tooltip title={signedIn ? 'Account — signed in' : 'Account — signed out'}>
                <IconButton
                    onClick={handleOpen}
                    aria-label="Account menu"
                    aria-haspopup="menu"
                    aria-expanded={anchorEl !== null}
                    sx={{
                        color: signedIn ? 'success.light' : (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.85)',
                        border: '1px solid',
                        borderColor: signedIn ? 'success.light' : (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)',
                        borderRadius: '50%',
                    }}
                >
                    <AccountCircle />
                </IconButton>
            </Tooltip>
            <Menu
                anchorEl={anchorEl}
                open={anchorEl !== null}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
                {signedIn && (
                    <MenuItem onClick={handleAccount}>
                        <ListItemIcon><ManageAccountsIcon /></ListItemIcon>
                        <ListItemText primary="My Account" />
                    </MenuItem>
                )}
                {/* Auth-adaptive entry: "Logout" when signed in, "Sign in" when not */}
                <AuthMenuItem
                    authenticatedContent={menuEntryContent('Logout', <LogoutIcon fontSize="small" />)}
                    unauthenticatedContent={menuEntryContent('Sign in', <LoginIcon fontSize="small" />)}
                />
            </Menu>
        </>
    );
}

/** ListItemIcon + ListItemText pair for menu entries with icons. */
function menuEntryContent(label: string, icon: ReactNode): ReactNode {
    return (
        <>
            <ListItemIcon>{icon}</ListItemIcon>
            <ListItemText primary={label} />
        </>
    );
}

export default UserMenu;