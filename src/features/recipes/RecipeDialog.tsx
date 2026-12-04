import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import Alert from '@mui/material/Alert';
import { useState, useEffect } from 'react';
import { RecipeEdit } from './RecipeEdit';
import { updateRecipe } from '../../api/recipes';
import { useAuth } from '../../context/AuthContext';
import type { Recipe } from '../../common/types';


interface RecipeDialogProps {
    recipe: Recipe;
    open: boolean;
    onClose: () => void;
}

export function RecipeDialog(props: RecipeDialogProps) {
    const { isAuthenticated, isKeycloakEnabled, userId, loading: authLoading } = useAuth();
    const [loading, setLoading] = useState(false);
    const [recipe, setRecipe] = useState<Recipe>(JSON.parse(JSON.stringify(props.recipe)));
    const [showAuthError, setShowAuthError] = useState(false);

    // Update recipe when props change
    useEffect(() => {
        setRecipe(JSON.parse(JSON.stringify(props.recipe)));
        setShowAuthError(false);
    }, [props.recipe, props.open]);

    // Determine if user can edit this recipe
    // Same logic as RecipeMenu (per design doc Option D)
    const canEdit = (() => {
        // Auth status not loaded yet: deny (never assume logged in while loading)
        if (authLoading) {
            return false;
        }

        // Dev mode: allow all actions
        if (!isKeycloakEnabled()) {
            return true;
        }
        
        // Not authenticated: no edit
        if (!isAuthenticated()) {
            return false;
        }
        
        // Authenticated but no userId available (e.g. older backend without
        // accountId in /auth/status) OR no recipe owner info: fall back to
        // authenticated check. Backend enforces actual ownership via JWT claims.
        if (!userId || !props.recipe.owner) {
            return true;
        }
        
        // Both userId and recipe owner available: check if they match
        return userId === props.recipe.owner;
    })();

    // Check auth when dialog opens and show error if user can't edit
    useEffect(() => {
        if (props.open && !canEdit) {
            setShowAuthError(true);
        }
    }, [props.open, canEdit]);

    const handleChangedRecipe = (changedRecipe: Recipe): void => {
        setRecipe(changedRecipe);
    }

    const submitRecipe = (): void => {
        if (!canEdit) {
            setShowAuthError(true);
            return;
        }
        
        setLoading(true);
        updateRecipe(String(recipe.id), recipe)
            .then(() => props.onClose())
            .catch((err) => {
                console.error('Failed to update recipe:', err);
                setLoading(false);
            });
    }

    const handleClose = () => {
        setShowAuthError(false);
        props.onClose();
    }

    return (
        <FormControl>
            <Dialog open={props.open} onClose={handleClose} aria-labelledby="form-dialog-title">
                <DialogTitle id="recipe-form-dialog-title">Edit Recipe</DialogTitle>
                <DialogContent>
                    {showAuthError && (
                        <Alert severity="error" style={{ marginBottom: '16px' }}>
                            You must be the owner of this recipe to edit it.
                        </Alert>
                    )}
                    <DialogContentText>
                        To edit the recipe, change the content and then submit the changes.
                    </DialogContentText>
                    {props.recipe.ownerName && (
                        <DialogContentText sx={{ mt: 1 }}>
                            Owner: {props.recipe.ownerName}
                        </DialogContentText>
                    )}
                    <RecipeEdit 
                        disabled={loading || !canEdit} 
                        recipe={recipe} 
                        onChange={handleChangedRecipe} 
                    />
                </DialogContent>
                <DialogActions>
                    <Button disabled={loading} onClick={handleClose} color="primary">
                        Cancel
                    </Button>
                    {loading && <CircularProgress size={25} />}
                    <Button 
                        disabled={loading || !canEdit} 
                        onClick={submitRecipe} 
                        color="primary"
                    >
                        Submit
                    </Button>
                </DialogActions>
            </Dialog>
        </FormControl>
    );
}
