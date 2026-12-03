import Backdrop from '@mui/material/Backdrop';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import React, { Fragment, useContext } from 'react';
import { PageHeader } from "../../common/components/PageHeader";
import { RecipeChips } from './RecipeChips';
import { RecipeCard } from './RecipeCard';
import { useSearchParams, useNavigate, useParams, Link } from 'react-router-dom';
import { TextContext } from '../../common/context/TextContext';
import { textFromContext } from '../../common/context/TextContextProvider';
import type { RecipeId } from '../../common/types';
import { getAllRecipes, searchRecipes, getSimilarRecipes } from '../../api/recipes';
import { useRecipeCount } from '../../context/RecipeCountContext';
import { useAuth } from '../../context/AuthContext';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

class RequestedRecipes {
    search: string | null;
    similarTo: string | null;
    recipeID: string | null | undefined;

    constructor(search: string | null, similarTo: string | null, recipeID: string | null | undefined) {
        this.search = search;
        this.similarTo = similarTo;
        this.recipeID = recipeID;
    }

    refreshAndisDifferent(search: string | null, similarTo: string | null, recipeID: string | undefined): boolean {
        console.log("change stuff")
        const isDifferent = (search !== this.search) || (similarTo !== this.similarTo) || (recipeID !== this.recipeID);
        console.log('isDifferent: ' + isDifferent)
        console.log(this.search)
        console.log(search)
        this.search = search;
        console.log(this.similarTo)
        console.log(similarTo)
        this.similarTo = similarTo;
        console.log(this.recipeID)
        console.log(recipeID)
        this.recipeID = recipeID;
        return isDifferent
    }

}

interface RecipesProps {
    onRecipesChange?: () => void; // deprecated — use useRecipeCount().refresh instead
}

export function Recipes(props: RecipesProps) {

    const [searchParams] = useSearchParams();
    const { recipe } = useParams();
    const navigate = useNavigate();

    const loading = React.useRef(false);
    const requestedRecipes = React.useRef(new RequestedRecipes(null, null, null));

    const [recipes, setRecipes] = React.useState<RecipeId[] | null>(null);

    const texts = useContext(TextContext);
    const { refresh: refreshRecipeCount } = useRecipeCount();
    const { isAuthenticated, isKeycloakEnabled } = useAuth();

    const handleDeleteRecipe = (removedID: RecipeId) => {
        // Notify both the legacy prop and the context
        props.onRecipesChange?.();
        refreshRecipeCount();

        if (recipes === null) {
            return;
        }

        const filtered = recipes.filter(value => value !== removedID);

        setRecipes(filtered);
    }

    const refreshRecipesIfChanged = (newRecipes: RecipeId[]) => {
        if (JSON.stringify(newRecipes) !== JSON.stringify(recipes)) {
            console.log('loading new recipes')
            console.log(newRecipes)
            console.log(recipes)
            setRecipes(newRecipes)
        }
    }

    const refreshRecipes = (): void => {
        if (shouldSearch()) {
            console.log('fetch search result')
            getSearchedRecipes();
        } else if (shouldGetSimilarResults()) {
            console.log('fetch similar result')
            getSimilarRecipesList()
        } else if (shouldGetAllRecipes()) {
            console.log('fetch all')
            getAllRecipesList()
        } else {
            console.log('fetch sepecific')
            if (recipe !== undefined) {
                refreshRecipesIfChanged([recipe]);
            }
        }
    }

    const shouldGetSimilarResults = (): boolean => {
        return searchParams.get('similar-to') !== null
    }

    const shouldSearch = (): boolean => {
        return searchParams.get('search') !== null
    }

    const shouldGetAllRecipes = (): boolean => {
        console.log(recipe)
        return recipe === undefined;
    }

    const getAllRecipesList = () => {
        loading.current = true;
        getAllRecipes()
            .then(recipeIds => refreshRecipesIfChanged(recipeIds as RecipeId[]))
            .catch(err => console.error('Failed to fetch recipes:', err))
            .finally(() => loading.current = false);
    }

    const getSearchedRecipes = () => {
        loading.current = true;
        const search = searchParams.get('search') ?? '';
        searchRecipes({ name: search, description: search })
            .then(recipeIds => refreshRecipesIfChanged(recipeIds as RecipeId[]))
            .catch(err => console.error('Failed to search recipes:', err))
            .finally(() => loading.current = false);
    }

    const getSimilarRecipesList = () => {
        loading.current = true;
        const similarTo = searchParams.get('similar-to') ?? '';
        getSimilarRecipes(similarTo)
            .then(recipeIds => refreshRecipesIfChanged(recipeIds as RecipeId[]))
            .catch(err => console.error('Failed to fetch similar recipes:', err))
            .finally(() => loading.current = false);
    }

    React.useEffect(() => {
        console.log('useEffect called');
        if (requestedRecipes.current.refreshAndisDifferent(searchParams.get('search'), searchParams.get('similar-to'), recipe)) {
            console.log('useEffect Changed');
            refreshRecipes();
        }
    })

    const handleDataDelete = (delData: string) => {

        searchParams.delete(delData)

        console.log(searchParams);
        const url = createPath(searchParams);

        console.log.apply(url)

        navigate({
            pathname: '/recipes',
            search: url
        });
    }

    const renderRecipes = (): React.ReactNode => {
        let result: React.ReactNode;
        if (recipes != null) {
            result = (
                <Fragment>
                    {recipes.map((recipeID) => <RecipeCard onRefresh={refreshRecipes} onDeleteRecipe={handleDeleteRecipe} key={recipeID} recipe={recipeID} />)}
                </Fragment>
            );
        } else if (loading.current) {
            result = (
                <div>
                    <Backdrop open={true}>
                        <CircularProgress size={50} />
                        Loading Recipes
                    </Backdrop>
                </div>
            );
        } else {
            result = (<div style={{ textAlign: 'center' }}>No Recipes Found</div>);
        }
        return result;
    }

    const createPath = (data: URLSearchParams): string => {
        const query = data.toString();
        return query === '' ? '' : `?${query}`;
    }

    // Show My Recipes button only if authenticated (or in dev mode)
    const showMyRecipesButton = !isKeycloakEnabled() || isAuthenticated();

    return (
        <React.Fragment>
            <PageHeader pageName={textFromContext(texts, 'recipesPageHeading')} />
            <p />
            
            {showMyRecipesButton && (
                <Box sx={{ mb: 2 }}>
                    <Button 
                        component={Link} 
                        to="/my-recipes"
                        variant="contained"
                        color="primary"
                        size="small"
                    >
                        <Typography variant="body2">View My Recipes</Typography>
                    </Button>
                </Box>
            )}
            
            <RecipeChips data={searchParams} loading={loading.current} handleChipDelete={handleDataDelete} />
            <p />
            {renderRecipes()}
        </React.Fragment>);
}
