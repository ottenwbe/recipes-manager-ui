import React from 'react';
import type { Recipe } from '../../common/types';

interface RecipeDescriptionProps {
    recipe: Recipe | null;
}

interface RecipeDescriptionPartProps {
    text: string;
}

export function RecipeDescription(props: RecipeDescriptionProps): React.ReactNode {
    if (props.recipe === null) {
        return null;
    }
    return props.recipe.description.split('\n').map((textPart, index) => <RecipeDescriptionPart key={index} text={textPart} />);
}

function RecipeDescriptionPart(props: RecipeDescriptionPartProps) {
    return (<div><p> {props.text} </p><p /></div>);
}
