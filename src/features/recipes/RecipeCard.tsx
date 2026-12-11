import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import CardMedia from '@mui/material/CardMedia';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LaunchIcon from '@mui/icons-material/Launch';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import UpdateIcon from '@mui/icons-material/Update';
import PublicIcon from '@mui/icons-material/Public';
import LockIcon from '@mui/icons-material/Lock';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RecipeAlert } from './RecipeAlerts';
import { RecipeDialog } from './RecipeDialog';
import { RecipeMenu } from './RecipeMenu';
import { Ingredients } from './Ingredients';
import { RecipeDescription } from './RecipeDescription';
import { deleteRecipe, getRecipeById, getRecipePicture } from '../../api/recipes';
import { useRecipeCount } from '../../context/RecipeCountContext';
import type { Recipe, RecipeId, RecipePicture } from '../../common/types';


export interface RecipeCardProps {
    recipe: RecipeId;
    onRefresh?: () => void;
    onDeleteRecipe?: (recipeId: RecipeId) => void;
}

export function RecipeCard(props: RecipeCardProps) {
    const [expanded, setExpanded] = useState(true);
    const [picture, setPicture] = useState<RecipePicture | string | null>(null);
    const [recipe, setRecipe] = useState<Recipe | null>(null);
    const [open, setOpen] = useState(false);
    const [lastError, setLastError] = useState('');
    const [openEditDialog, setOpenEditDialog] = useState(false);
    const [recipeRevision, setRecipeRevision] = useState(0);
    const [name, setName] = useState<string | number>(Math.random());

    const anchorRef = useRef<HTMLButtonElement | null>(null);
    const navigate = useNavigate();
    const { refresh: refreshRecipeCount, refreshPersonal: refreshPersonalRecipeCount } = useRecipeCount();

    const handleOpen = () => {
        if (recipe?.id !== undefined) {
            navigate('/recipes/' + recipe.id);
        }
    }

    const handleDelete = () => {
        if (recipe?.id === undefined) {
            return;
        }

        const recipeId = String(recipe.id);
        deleteRecipe(recipeId)
            .then(() => {
                props.onDeleteRecipe?.(recipeId);
                // Keep the menu badge in sync (e.g. "My Recipes" personal count)
                refreshRecipeCount();
                refreshPersonalRecipeCount();
            })
            .catch(err => {
                console.error(err);
                setLastError("Could not delete recipe. Try again later...");
            });
    }

    const refreshRecipe = useCallback((amount?: string, updateVersion = false) => {
        const servings = amount !== undefined ? parseInt(amount, 10) : undefined;
        let currentRevision = recipeRevision;
        if (updateVersion) {
            currentRevision += 1
            setRecipeRevision(currentRevision)
        }

        getRecipeById(String(props.recipe), servings)
            .then(data => { setRecipe(data); setName(data.name); return data; })
            .then((recipe) => {
                if ((recipe != null
                    && recipe.pictureLink != null)
                    && (recipe.pictureLink.length > 0)
                    && (recipe.pictureLink[0] !== '')) {
                    getRecipePicture(String(recipe.id), recipe.pictureLink[0])
                        .then(data => setPicture({ picture: data.picture } as RecipePicture))
                        .catch(err => console.error('Failed to load picture:', err));
                }
            }).catch((err) => { console.log(err); setLastError('Failed to load recipe: ' + props.recipe) });
    }, [props.recipe, recipeRevision]);

    useEffect(() => {
        refreshRecipe();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Only run on mount similar to componentDidMount

    const handleExpandClick = () => {
        setExpanded(!expanded);
    };

    const handleSubmit = (event: React.ChangeEvent<HTMLInputElement>) => {
        refreshRecipe(event.target.value);
        event.preventDefault();
    }

    const handleMoreClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        handleToggle()
        event.preventDefault();
    }

    const handleEdit = () => {
        setOpenEditDialog(true);
    }

    const onCloseDialog = () => {
        setOpenEditDialog(false);
        refreshRecipe();
    }

    const handleToggle = () => {
        setOpen(!open);
    }

    const handleClose = (event: MouseEvent | TouchEvent) => {
        if (anchorRef.current && event.target instanceof Node && anchorRef.current.contains(event.target)) {
            return;
        }

        setOpen(false);
    }

    const handleListKeyDown: React.KeyboardEventHandler = (event) => {
        if (event.key === 'Tab') {
            event.preventDefault();
            setOpen(false);
        }
    }

    const handleOnCloseError = () => {
        setLastError('');
    }

    const handleReset = () => {
        refreshRecipe(undefined, true)
    }

    const handleSimilar = () => {
        if (recipe?.id !== undefined) {
            navigate('/recipes?similarTo=' + recipe.id);
            setOpen(false);
        }
    }

    const keyName = (prefix: string): string => {
        return prefix + name + recipeRevision
    }

    const renderIngredients = (): React.ReactNode => {
        if (recipe != null) {
            return (<Ingredients key={keyName("ingredients")} ingredients={recipe.components} />);
        }
        else {
            return '';
        }
    }
    const renderCardMedia = (): React.ReactNode => {
        if (typeof picture === 'object' && picture !== null) {
            return (<CardMedia key={keyName("pictures")} className="media" image={picture.picture} style={{ height: 0, paddingTop: '56.25%' }} title="dish" />);
        }
        else
            return '';
    }

    return (
        <div key={keyName("recipe")}>
            {recipe !== null && <RecipeDialog key={keyName("recipeDialog")} recipe={recipe} open={openEditDialog} onClose={onCloseDialog} />}
            <Card key={keyName("card")}>
                <CardHeader 
                    key={keyName("cardheader")} 
                    title={recipe != null ? recipe.name : ""} 
                    subheader={
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span>Recipe</span>
                            {recipe?.ownerName && (
                                <Chip 
                                    label={`Owner: ${recipe.ownerName}`} 
                                    size="small"
                                    variant="outlined"
                                    sx={{ color: (theme) => theme.palette.getContrastText(theme.palette.primary.main), borderColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}
                                />
                            )}
                            {recipe?.visibility && (
                                <Chip 
                                    icon={recipe.visibility === 'private' ? <LockIcon fontSize="small" /> : <PublicIcon fontSize="small" />}
                                    label={recipe.visibility === 'private' ? 'Private' : 'Public'}
                                    size="small"
                                    variant="outlined"
                                    color={recipe.visibility === 'private' ? 'error' : 'success'}
                                    sx={{ color: (theme) => theme.palette.getContrastText(theme.palette.primary.main), borderColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}
                                />
                            )}
                        </div>
                    }
                    sx={{ backgroundColor: (theme) => theme.palette.primary.main }}
                    action={<div>
                        <IconButton onClick={handleOpen} aria-expanded={expanded} aria-label="Show more">
                            <LaunchIcon />
                        </IconButton>
                        <IconButton onClick={handleExpandClick} aria-expanded={expanded} aria-label="Show more">
                            <ExpandMoreIcon />
                        </IconButton>
                        <IconButton ref={anchorRef} onClick={handleMoreClick} aria-label="Menu">
                            <MoreVertIcon />
                        </IconButton>
                    </div>} 
                />
                <RecipeAlert
                    key={keyName("recipeAlert")}
                    enabled={lastError !== ""}
                    message={lastError}
                    onClose={handleOnCloseError}
                />
                <Collapse key={keyName("collapse")} in={expanded} timeout="auto" unmountOnExit>
                    {renderCardMedia()}
                    <CardContent key={keyName("cardcontent")}>
                        <Typography component="div" align='right'>
                            <IconButton onClick={handleReset} color="primary">
                                <UpdateIcon />
                            </IconButton>
                            <TextField
                                name="servings"
                                type="number"
                                label="Servings"
                                defaultValue={recipe !== null ? recipe.servings : 0}
                                onChange={handleSubmit}
                            />
                            <p />
                        </Typography>
                        {renderIngredients()}
                        <RecipeDescription recipe={recipe} />
                    </CardContent>
                </Collapse>
                <RecipeMenu 
                    open={open} 
                    onListKeyDown={handleListKeyDown} 
                    menuRef={anchorRef} 
                    onEdit={handleEdit} 
                    onDelete={handleDelete} 
                    onClose={handleClose} 
                    onFindSimilar={handleSimilar} 
                    onOpen={handleOpen} 
                    recipeOwner={recipe?.owner}
                    recipeId={recipe?.id}
                />
            </Card></div>);
}
