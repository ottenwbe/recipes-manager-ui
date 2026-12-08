import { Button } from '@mui/material';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Chip from '@mui/material/Chip';
import React from 'react';
import { connectSource, syncSource } from '../../api/sources';
import type { RecipeSource } from '../types';

interface SourceProps {
    source: RecipeSource;
}

export function Source(props: SourceProps): React.JSX.Element {

    const [loading, setLoading] = React.useState(false);

    const onConnectClick = (): void => {
        console.log(window.location.href);
        connectSource(String(props.source.id), window.location.href)
            .then((oAuthURL) => {
                window.location.href = oAuthURL;
            })
            .catch((err) => console.error(err));
    };

    const onSyncClick = (): void => {
        setLoading(true);
        syncSource(String(props.source.id))
            .catch((err) => console.error(err))
            .finally(() => setLoading(false));
    };

    return (<div>
            <Card sx={{ textAlign: 'center' }}>
            <CardHeader 
                title={props.source.name} 
                subheader={
                    props.source.accId ? `AccID: ${props.source.accId}` : undefined
                }
                sx={{ textAlign: 'center', backgroundColor: (theme) => theme.palette.primary.main }}
            />
            <CardContent>
                {props.source.accId && (
                    <Chip 
                        label={`AccID: ${props.source.accId}`} 
                        size="small"
                        variant="outlined"
                        sx={{ mb: 2, display: 'inline-block' }}
                    />
                )}
                <Button variant="contained" disabled={loading} color="primary" onClick={onConnectClick}>Connect</Button>
                <Button variant="contained" disabled={!props.source.connected || loading} onClick={onSyncClick} color="primary">Import</Button>
                {loading && <CircularProgress size={45} />}
            </CardContent>
        </Card>
    </div>);
}
