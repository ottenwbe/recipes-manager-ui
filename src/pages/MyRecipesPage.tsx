import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Chip,
} from '@mui/material';
import { RecipeCard } from '../features/recipes/RecipeCard';
import { PageHeader } from '../common/components/PageHeader';
import { getMyRecipes } from '../api/recipes';
import { useAuth } from '../context/AuthContext';
import type { RecipeId } from '../common/types';

/**
 * MyRecipesPage - Displays recipes owned by the authenticated user
 * 
 * This page shows only recipes that belong to the current user.
 * In dev mode (Keycloak disabled), it shows all recipes.
 */
export function MyRecipesPage() {
  const { isAuthenticated, isKeycloakEnabled, loading: authLoading } = useAuth();
  const [recipes, setRecipes] = useState<RecipeId[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const navigate = useNavigate();

  const fetchMyRecipes = useCallback(async () => {
    if (!isAuthenticated() && isKeycloakEnabled()) {
      // Not authenticated in production mode
      setError('Please log in to view your recipes');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      // In dev mode, getMyRecipes will return [] or handle gracefully
      const myRecipes = await getMyRecipes();
      // Backend returns full recipe objects — the page works with IDs
      setRecipes(myRecipes.map((r) => r.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load your recipes');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, isKeycloakEnabled]);

  useEffect(() => {
    fetchMyRecipes();
  }, [fetchMyRecipes]);

  const handleDeleteRecipe = (deletedId: RecipeId) => {
    if (recipes) {
      setRecipes(recipes.filter(id => id !== deletedId));
    }
  };

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
        <CircularProgress />
      </Box>
    );
  }

  // In dev mode, show a notice
  if (!isKeycloakEnabled()) {
    return (
      <Box sx={{ padding: 2 }}>
        <Alert severity="info" sx={{ mb: 2 }}>
          <strong>Dev Mode:</strong> Authentication is disabled. My Recipes view shows recipes owned by authenticated users.
        </Alert>
        
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', padding: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : recipes && recipes.length > 0 ? (
          <>
            <PageHeader pageName="My Recipes" />
            <Chip label={`${recipes.length} recipe${recipes.length !== 1 ? 's' : ''}`} sx={{ mb: 2 }} />
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {recipes.map(recipeId => (
                <RecipeCard 
                  key={String(recipeId)} 
                  recipe={recipeId} 
                  onDeleteRecipe={handleDeleteRecipe}
                />
              ))}
            </Box>
          </>
        ) : (
          <Alert severity="info">No recipes found. Create some recipes to see them here.</Alert>
        )}
      </Box>
    );
  }

  // Production mode - require authentication
  if (!isAuthenticated()) {
    return (
      <Box sx={{ padding: 2 }}>
        <Alert severity="warning">
          Please <strong>log in</strong> to view your recipes.
        </Alert>
      </Box>
    );
  }

  // Authenticated user in production mode
  return (
    <Box sx={{ padding: 2 }}>
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', padding: 4 }}>
          <CircularProgress />
        </Box>
      ) : recipes && recipes.length > 0 ? (
        <>
          <PageHeader pageName="My Recipes" />
          <Chip label={`${recipes.length} recipe${recipes.length !== 1 ? 's' : ''}`} sx={{ mb: 2 }} />
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {recipes.map(recipeId => (
              <RecipeCard 
                key={String(recipeId)} 
                recipe={recipeId} 
                onDeleteRecipe={handleDeleteRecipe}
              />
            ))}
          </Box>
        </>
      ) : (
        <Alert severity="info">
          You don't have any recipes yet. 
          <Typography 
            component="span" 
            onClick={() => navigate('/add')} 
            sx={{ cursor: 'pointer', color: 'primary.main', textDecoration: 'underline' }}
          >
            Create one now
          </Typography>.
        </Alert>
      )}
    </Box>
  );
}

export default MyRecipesPage;
