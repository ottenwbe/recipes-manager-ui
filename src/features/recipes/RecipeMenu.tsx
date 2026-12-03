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
    /** Recipe's account ID (owner). If provided, only owner can edit/delete. */
    recipeAccId?: string;
}

export function RecipeMenu(props: RecipeMenuProps) {
    const { isAuthenticated, isKeycloakEnabled } = useAuth();
    
    // Check if user can edit/delete this recipe
    // In dev mode (Keycloak disabled), allow all actions for testing
    // In production mode, only allow if authenticated
    // Note: We don't have the current user's account ID yet to verify ownership,
    // so we just check authentication. The backend will enforce ownership.
    const canEditOrDelete = !isKeycloakEnabled() || isAuthenticated();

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
