import React,  { useContext } from 'react';
import Paper from '@mui/material/Paper';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import CardContent from '@mui/material/CardContent';
import { PageHeader } from './PageHeader';
import { Link } from 'react-router-dom';
import { textFromContext } from '@context/TextContextProvider';
import { TextContext } from '@context/TextContext';

export function Home() {

        const texts = useContext(TextContext);

        return (<React.Fragment>
            <PageHeader pageName="Recipe News" />
            <Card sx={{ textAlign: 'center' }}>
                <CardHeader title={textFromContext(texts, 'welcome')} subheader={textFromContext(texts, 'welcomesSub')} sx={{ textAlign: 'center', backgroundColor: (theme) => theme.palette.primary.main }} />
                <CardContent>
                    <Paper />

                        Look at all our recipes at:

                        <p>
                            <Link to="/recipes">Recipes</Link>
                        </p>

                        Or get a random Recipe at:

                        <p>
                            <Link to="/rand">Random Recipes</Link>
                        </p>
                </CardContent>
            </Card>
        </React.Fragment>);
    
}
