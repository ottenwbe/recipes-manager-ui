import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import React, { useState } from 'react';
import { RecipeEdit } from './RecipeEdit';
import { RecipeUpdateDialog } from './RecipeUpdateDialog';
import { createRecipe } from '../../api/recipes';
import { PageHeader } from '../../common/components/PageHeader';
import { useNavigate } from 'react-router-dom';
import type { Ingredient, Recipe } from '../../common/types';
import { useRecipeCount } from '../../context/RecipeCountContext';
import { useAuth } from '../../context/AuthContext';

interface RecipeFormProps {
    onRecipesChange?: () => void;
}

function newRecipe(): Recipe {
    return {
        name: 'My Recipe',
        servings: 1,
        description: '',
        visibility: 'public',
        components: [newIngredient()]
    }
}

function newIngredient(): Ingredient {
    return {
        name: "",
        amount: 1,
        unit: "",
        id: new Date().getTime()
    }
}

export function RecipeForm(props: RecipeFormProps) {
    const [recipe, setRecipe] = useState(newRecipe());
    const [openDialog, setOpenDialog] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);

    const navigate = useNavigate();
    const { refresh: refreshRecipeCount, refreshPersonal: refreshPersonalRecipeCount } = useRecipeCount();

    const handleSubmitStart = () => {
        setOpenDialog(true);
        setSubmitting(true);
        setSubmitSuccess(true);
    };

    const handleDialogClose = () => {
        if (submitSuccess) {
            navigate({
                pathname: '/recipes',
                search: ''
            });
        }
        setOpenDialog(false);
        setSubmitSuccess(true);
    };

    const handleChange = (recipe: Recipe) => {
        setRecipe(recipe);
    }

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        handleSubmitStart();
        createRecipe(recipe)
        .then(() => setSubmitSuccess(true))
        .catch(() => setSubmitSuccess(false))
        .then(() => {
            props.onRecipesChange?.();
            refreshRecipeCount();
            refreshPersonalRecipeCount();
        })
        .finally(() => setSubmitting(false));
        event.preventDefault();
    }

    const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();

    return (
        <React.Fragment>
            <PageHeader pageName="Add Recipe" />

            <RecipeUpdateDialog open={openDialog} submitSuccess={submitSuccess} submitting={submitting} onClose={handleDialogClose} />

            {loading ? (
                <Chip
                    label="Checking authentication..."
                    color="default"
                    sx={{ mb: 2 }}
                />
            ) : !isKeycloakEnabled() ? (
                <Chip 
                    label="Dev Mode: Recipe will be created without authentication"
                    color="warning"
                    sx={{ mb: 2 }}
                />
            ) : !isAuthenticated() ? (
                <Chip 
                    label="Please log in to create recipes"
                    color="error"
                    sx={{ mb: 2 }}
                />
            ) : (
                <Chip 
                    label={`Auth enabled - recipe will belong to your account`}
                    color="success"
                    sx={{ mb: 2 }}
                />
            )}

            <form onSubmit={handleSubmit}>
                <h1>Compose your Recipe</h1>
                <br />
                <RecipeEdit recipe={recipe} onChange={handleChange} />
                <p />
                <Button fullWidth variant="outlined" type="submit" value="Submit" color="primary" disabled={submitting}>
                    Submit
                </Button>
                <p />
            </form>
        </React.Fragment>
    );
}
