import React, { useEffect, useState } from 'react';
import { getSources } from '../../api/sources';
import { Source } from './Source';
import { PageHeader } from './PageHeader';
import type { RecipeSource } from '../types';

export function Sources(): React.JSX.Element {

    const [sources, setSources] = useState<Record<string, RecipeSource> | null>(null);

    useEffect(() => {
        getSources()
            .then(setSources)
            .catch((error) => console.log(error));
    }, []);

    return (<div>
        <PageHeader pageName="Recipe Sources" />
        {sources != null ? Object.values(sources).map((val, index) => <Source key={index} source={val} />) : "No Sources Found"}
    </div>);
}
