import { useEffect } from 'react';
import Button from '@mui/material/Button';
import KeyIcon from '@mui/icons-material/Key';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import CardContent from '@mui/material/CardContent';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { Container, Typography } from '@mui/material';
import { Footer } from './Footer';
import { TextContextComponent } from '@context/TextContextProvider';
import logo from '../../assets/logo.svg';

const theme = createTheme({
    palette: {
        primary: {
            main: '#90caf9',
        },
        secondary: {
            main: '#f50057',
        },
    },
});

interface LoginProps {
    onLogin: () => void;
}

export function Login({ onLogin }: LoginProps) {
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Enter') {
                onLogin();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [onLogin]);

    return (
        <ThemeProvider theme={theme}>
            <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
                {/* Header with logo */}
                <div style={{
                    backgroundColor: '#2196f9',
                    padding: '16px 24px',
                    display: 'flex',
                    alignItems: 'center'
                }}>
                    <img src={logo} alt="Recipes Manager Logo" style={{ height: '32px', marginRight: '16px' }} />
                    <Typography variant="h6" style={{ color: 'white' }}>
                        <TextContextComponent value='appName' />
                    </Typography>
                </div>

                {/* Main content */}
                <Container maxWidth="sm" sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', py: 4 }}>
                    <Card sx={{ width: '100%', maxWidth: 400 }}>
                        <CardHeader 
                            title="Please Log In"
                            style={{ textAlign: 'center', backgroundColor: '#2196f9', color: 'white' }}
                        />
                        <CardContent sx={{ textAlign: 'center', pt: 4 }}>
                            <Typography variant="body1" sx={{ mb: 2 }}>
                                Welcome to Recipes Manager!
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                                Manage your personal recipe collection with ease. Create, edit, and organize recipes. 
                                Import from various sources. Get personalized recommendations based on your preferences.
                            </Typography>
                            <Button 
                                onClick={onLogin} 
                                variant="contained"
                                endIcon={<KeyIcon />}
                                size="large"
                                sx={{ mt: 2, backgroundColor: '#2196f9', color: 'white' }}
                            >
                                Login with Keycloak
                            </Button>
                            <Typography variant="body2" sx={{ mt: 2, mb: 1 }}>
                                Don't have an account?
                            </Typography>
                            <Button 
                                variant="outlined"
                                onClick={() => window.location.replace('/api/v1/auth/keycloak/login?signup=true')}
                                endIcon={<KeyIcon />}
                                size="large"
                                sx={{ backgroundColor: 'white', color: '#2196f9', borderColor: '#2196f9' }}
                            >
                                Sign Up with Keycloak
                            </Button>
                        </CardContent>
                    </Card>
                </Container>

                {/* Footer */}
                <Footer />
            </div>
        </ThemeProvider>
    );
}
