import { Table, TableBody, TableContainer, TableHead, TableRow } from '@mui/material';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import DeleteIcon from '@mui/icons-material/Delete';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import React, { useContext } from 'react';
import { TextContext } from '../../common/context/TextContext';
import { textFromContext } from '../../common/context/TextContextProvider';
import type { Ingredient, Recipe } from '../../common/types';
import type { RecipeVisibility } from '../../api/types';

interface IngredientsEditProps {
    disabled?: boolean;
    ingredients: Ingredient[];
    onIngredientsChange: (ingredients: Ingredient[]) => void;
}

interface IngredientsRowEditProps {
    disabled?: boolean;
    index: number;
    ingredient: Ingredient;
    onRemoveRow: (index: number) => void;
    onRowChange: (index: number, ingredient: Ingredient) => void;
}

interface RecipeEditProps {
    disabled?: boolean;
    recipe: Recipe;
    onChange: (recipe: Recipe) => void;
}

function newIngredient(): Ingredient {
    return {
        name: "",
        amount: 1,
        unit: "",
        id: new Date().getTime()
    }
}

function makeEditableRecipe(recipe: Recipe): Recipe {
    const editableRecipe = JSON.parse(JSON.stringify(recipe)) as Recipe
    editableRecipe.components = recipe.components.map((ingredient, index) => {
        return {
            name: ingredient.name,
            amount: ingredient.amount,
            unit: ingredient.unit,
            id: index.toString() + new Date().getTime().toString()
        }
    });
    return editableRecipe;
}

const IngredientsEdit = (props: IngredientsEditProps) => {

    const handleAddIngredient = () => {
        props.ingredients.push(newIngredient())
        props.onIngredientsChange(props.ingredients)
    }

    const handleRemoveIngredient = (index: number) => {
        props.ingredients.splice(index, 1)
        props.onIngredientsChange(props.ingredients)
    }

    const handleChangeIngredient = (index: number, ingredient: Ingredient) => {
        props.ingredients[index] = ingredient
        props.onIngredientsChange(props.ingredients)
    }

    const rows = props.ingredients.map((ingredient, index) => {
        return <IngredientsRowEdit
            key={ingredient.id}
            index={index}
            disabled={props.disabled}
            ingredient={ingredient}
            onRemoveRow={handleRemoveIngredient}
            onRowChange={handleChangeIngredient} />
    });

    return (
        <div>
            <TableContainer>
            <Table className="table">
                <TableHead>
                    <TableRow>
                        <td>
                            Ingredients
                        </td>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {rows}
                </TableBody>
            </Table>
            </TableContainer>
            <p />
            <Button
                disabled={props.disabled}
                fullWidth
                variant="outlined"
                value="Add"
                color="primary"
                onClick={handleAddIngredient}>
                Add Ingredient
            </Button>
        </div>
    );
}

const IngredientsRowEdit = (props: IngredientsRowEditProps) => {

    const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = event.currentTarget;

        if (name === 'amount') {
            props.ingredient.amount = parseFloat(value);
        } else if (name === 'unit') {
            props.ingredient.unit = value;
        } else if (name === 'name') {
            props.ingredient.name = value;
        }

        props.onRowChange(props.index, props.ingredient)
    }

    const handleRemove = () => {
        props.onRemoveRow(props.index)
    }

    return (
        <TableRow>
            <td>
                <TextField
                    disabled={props.disabled}
                    name="amount"
                    id={"standard-amount" + props.index}
                    label="Amount"
                    type="number"
                    slotProps={{ htmlInput: { step: 0.01 } }}
                    fullWidth
                    defaultValue={props.ingredient.amount}
                    onChange={handleChange}
                    variant="standard"
                />
            </td>
            <td>
                <TextField
                    disabled={props.disabled}
                    name="unit"
                    id={"standard-unit" + props.index}
                    label="Unit"
                    fullWidth
                    defaultValue={props.ingredient.unit}
                    onChange={handleChange}
                    variant="standard"
                />
            </td>
            <td>
                <TextField
                    disabled={props.disabled}
                    name="name"
                    id={"standard-name" + props.index}
                    label="Ingredient"
                    fullWidth
                    defaultValue={props.ingredient.name}
                    onChange={handleChange}
                    variant="standard"
                />
            </td>
            <td>
                <IconButton disabled={props.disabled} aria-label="delete" onClick={handleRemove}>
                    <DeleteIcon />
                </IconButton>
            </td>
        </TableRow>
    );
}

export function RecipeEdit(props: RecipeEditProps) {

    const [editableRecipe] = React.useState(makeEditableRecipe(props.recipe));
    const texts = useContext(TextContext);

    const handleIngredientsChange = (ingredients: Ingredient[]) => {
        editableRecipe.components = ingredients
        props.onChange(editableRecipe)
    }

    const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = event.currentTarget;

        if (name === 'name') {
            editableRecipe.name = value;
        } else if (name === 'servings') {
            editableRecipe.servings = parseInt(value, 10);
        } else if (name === 'description') {
            editableRecipe.description = value;
        }

        props.onChange({ ...editableRecipe });

        event.preventDefault()
    }

    const handleVisibilityChange = (_event: React.ChangeEvent<HTMLInputElement>, value: string) => {
        editableRecipe.visibility = value as RecipeVisibility;
        props.onChange({ ...editableRecipe });
    }

    return (
        <Box>
            <Box sx={{ width: '50%' }}>
                <TextField
                    disabled={props.disabled}
                    name="name"
                    required id="standard-required"
                    label={textFromContext(texts, "recipeFormTitle")}
                    fullWidth
                    defaultValue={editableRecipe.name}
                    onChange={handleChange}
                    variant="standard"
                />
            </Box>
            <Box sx={{ width: '50%' }}>
                <TextField
                    disabled={props.disabled}
                    name="servings"
                    id="standard-number"
                    type="number"
                    label="Servings"
                    fullWidth
                    defaultValue={editableRecipe.servings}
                    onChange={handleChange}
                    variant="standard"
                />
            </Box>
            <p />
            <IngredientsEdit
                disabled={props.disabled}
                ingredients={editableRecipe.components}
                onIngredientsChange={handleIngredientsChange}
            />
            <p />
            <div>
                <TextField
                    disabled={props.disabled}
                    name="description"
                    id="standard-multiline"
                    label="Description"
                    multiline
                    fullWidth
                    rows={10}
                    defaultValue={editableRecipe.description}
                    variant="outlined"
                    onChange={handleChange}
                />
            </div>
            <p />
            <FormControl disabled={props.disabled}>
                <FormLabel id="visibility-radio-group-label">Visibility</FormLabel>
                <RadioGroup
                    row
                    aria-labelledby="visibility-radio-group-label"
                    name="visibility"
                    value={editableRecipe.visibility || 'public'}
                    onChange={handleVisibilityChange}
                >
                    <FormControlLabel value="public" control={<Radio />} label="Public (visible to all authenticated users)" />
                    <FormControlLabel value="private" control={<Radio />} label="Private (only visible to you)" />
                </RadioGroup>
            </FormControl>
        </Box>);
}
