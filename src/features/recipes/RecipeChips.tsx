import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import type { ReactElement } from 'react';

interface RecipeChipsProps {
    data: URLSearchParams;
    loading: boolean;
    handleChipDelete?: (key: string) => void;
}

export function RecipeChips(props: RecipeChipsProps) {

    const chips: ReactElement[] = [];

    props.data.forEach((value, key) => {
        console.log('chip')
        console.log(value)
        console.log(key)
        if (value !== undefined) {
            chips.push(<Chip
                color="secondary"
                key={key}
                label={key + '=' + value}
                onDelete={props.handleChipDelete !== undefined ? () => props.handleChipDelete?.(key) : undefined}
            />);
        }
    })

    return (
        <Paper>
            {props.loading ? "" : chips}
        </Paper>
    );
}
