import { useEffect, useState } from 'react';
import { PageHeader } from '../../common/components/PageHeader';
import { RecipeCard } from './RecipeCard';
import { getRandomRecipe } from '../../api/recipes';
import type { Recipe } from '../../common/types';

export function RandomRecipe() {
    const [recipe, setRecipe] = useState<Recipe | null>(null);

    useEffect(() => {
        getRandomRecipe()
            .then(setRecipe)
            .catch(() => setRecipe(null));
    }, []);

    return (
        <div>
            <PageHeader pageName="Random Recipe" />
            {recipe?.id !== undefined ? <RecipeCard key={recipe.id} recipe={recipe.id} /> : "No Recipe Found"}
        </div>
    );
}
