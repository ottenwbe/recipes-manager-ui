import React, { Component } from 'react';
import { getSources } from '../../api/sources';
import { Source } from './Source';
import { PageHeader } from './PageHeader';
import type { RecipeSource } from '../types';

interface SourcesState {
    sources: Record<string, RecipeSource> | null;
}

export class Sources extends Component<Record<string, never>, SourcesState> {

    state: SourcesState = {
        sources: null,
    };

    componentDidMount(): void {
        getSources()
            .then((sources) => this.setState({ sources }))
            .catch((error) => console.log(error));
    }

    render(): React.JSX.Element {
        return (<div>
            <PageHeader pageName="Recipe Sources" />
            {this.state.sources != null ? Object.values(this.state.sources).map((val, index) => <Source key={index} source={val} />) : "No Sources Found"}
        </div>);
    }
}
