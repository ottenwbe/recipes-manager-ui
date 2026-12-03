import ClickAwayListener from '@mui/material/ClickAwayListener';
import Grow from '@mui/material/Grow';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import React from 'react';
import { useAuth } from '../../context/AuthContext';

interface RecipeMenuProps {
    open: boolean;
    menuRef: React.RefObject<HTMLButtonElement | null>;
    onClose: (event: MouseEvent | TouchEvent) => void;
    onDelete: () => void;
    onEdit: () => void;
    onFindSimilar: () => void;
    onListKeyDown: React.KeyboardEventHandler;
    onOpen: () => void;
    /** Recipe's account ID (owner). If provided and userId is available, only owner can edit/delete. */
    recipeAccId?: string;
    /** Recipe ID for ownership check */
    recipeId?: string | number;
}

export function RecipeMenu(props: RecipeMenuProps) {
    const { isAuthenticated, isKeycloakEnabled, userId, loading: authLoading } = useAuth();

    // Determine if user can edit/delete this recipe
    //
    // Strategy (per design doc Option D):
    // - While auth status is still loading: no edit/delete (safe default)
    // - Dev mode (Keycloak disabled): Allow all actions for testing
    // - Production mode without userId: Fall back to isAuthenticated() only
    //   (backend will enforce ownership anyway via JWT claims)
    // - Production mode with userId: Check if current user owns the recipe
    //
    const canEditOrDelete = (() => {
        // Auth status not loaded yet: deny (never assume logged in while loading)
        if (authLoading) {
            return false;
        }

        // Dev mode: allow all actions
        if (!isKeycloakEnabled()) {
            return true;
        }
        
        // Not authenticated: no edit/delete
        if (!isAuthenticated()) {
            return false;
        }
        
        // Authenticated but no userId available (backend doesn't expose /auth/me)
        // OR no recipe owner info: fall back to authenticated check
        // Backend will enforce actual ownership via JWT claims
        if (!userId || !props.recipeAccId) {
            return true;
        }
        
        // Both userId and recipe owner available: check if they match
        return userId === props.recipeAccId;
    })();

    return (
        <Popper open={props.open} anchorEl={props.menuRef.current} role={undefined} transition disablePortal>
            {({ TransitionProps, placement }) => (
                <Grow
                    {...TransitionProps}
                    style={{ transformOrigin: placement === 'bottom' ? 'center top' : 'center bottom' }}
                >
                    <Paper>
                        <ClickAwayListener onClickAway={props.onClose}>
                            <MenuList autoFocusItem={props.open} id="menu-list-grow" onKeyDown={props.onListKeyDown}>
                                <MenuItem onClick={props.onOpen}>Open</MenuItem>
                                {canEditOrDelete && (
                                    <MenuItem onClick={props.onEdit}>Edit</MenuItem>
                                )}
                                {canEditOrDelete && (
                                    <MenuItem onClick={props.onDelete}>Delete</MenuItem>
                                )}
                                <MenuItem onClick={props.onFindSimilar}>Find Similar Recipes</MenuItem>
                            </MenuList>
                        </ClickAwayListener>
                    </Paper>
                </Grow>
            )}
        </Popper>
    );
}
