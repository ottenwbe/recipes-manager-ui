import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import type { Ingredient } from '../../common/types';

interface IngredientsRowProps {
    ingredient: Ingredient;
}

interface IngredientsProps {
    ingredients: Ingredient[];
}

const IngredientsRow = (props: IngredientsRowProps) => {
    return (
        <TableRow>
            <TableCell>
                {props.ingredient.amount !== -1 ? props.ingredient.amount : ""}
            </TableCell>
            <TableCell>
                {props.ingredient.unit}
            </TableCell>
            <TableCell>
                {props.ingredient.name}
            </TableCell>
        </TableRow>
    );
};

export function Ingredients({ ingredients }: IngredientsProps) {
    if (ingredients != null) {
        const rows = ingredients.map((ingredient, index) => {
            return <IngredientsRow key={index} ingredient={ingredient} />
        });
        return (
            <TableContainer >
                <Table className="recipes-table">
                    <TableHead>
                        <TableRow>
                            <TableCell>Amount</TableCell>
                            <TableCell>Unit</TableCell>
                            <TableCell>Ingredients</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {rows}
                    </TableBody>
                </Table>
            </TableContainer>);
    } else {
        return ""
    }
}
