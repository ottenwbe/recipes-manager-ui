import React, { useEffect, useState } from 'react';
import { getAccountSources } from '../../api/sources';
import { Source } from './Source';
import { PageHeader } from './PageHeader';
import { useAuth } from '../../context/AuthContext';
import type { AccountSource } from '../../api/types';
import type { RecipeSource } from '../types';

/**
 * Convert AccountSource to RecipeSource for backward compatibility
 */
function convertToRecipeSource(accountSource: AccountSource): RecipeSource {
  return {
    id: accountSource.id,
    name: accountSource.name,
    connected: accountSource.syncStatus === 'synced',
    accId: accountSource.accountId,
  };
}

/**
 * Convert AccountSource[] to Record<string, RecipeSource> for backward compatibility
 */
function convertSources(sources: AccountSource[]): Record<string, RecipeSource> {
  const result: Record<string, RecipeSource> = {};
  sources.forEach(source => {
    result[source.id] = convertToRecipeSource(source);
  });
  return result;
}

export function Sources(): React.JSX.Element {
    const { isKeycloakEnabled, loading: authLoading } = useAuth();

    const [sources, setSources] = useState<Record<string, RecipeSource> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        // In dev mode or if not authenticated, try to load sources anyway
        // The API will return empty if not authenticated
        setLoading(true);
        getAccountSources()
            .then((accountSources: AccountSource[]) => {
                setSources(convertSources(accountSources));
            })
            .catch((error) => {
                console.error(error);
                setError('Failed to load sources');
            })
            .finally(() => setLoading(false));
    }, []);

    // Show deprecation notice - old Sources page will be replaced by AccountSourcesPage
    return (<div>
        <PageHeader pageName="Recipe Sources" />
        {!authLoading && !isKeycloakEnabled() ? (
            <p style={{ color: 'orange' }}>
                <strong>Note:</strong> This page will be replaced by the new Account Sources page. 
                Sources are now account-specific.
            </p>
        ) : null}
        {loading ? (
            <p>Loading sources...</p>
        ) : error ? (
            <p style={{ color: 'red' }}>{error}</p>
        ) : sources != null && Object.keys(sources).length > 0 ? (
            Object.values(sources).map((val, index) => <Source key={index} source={val} />)
        ) : (
            <p>No Sources Found</p>
        )}
    </div>);
}
