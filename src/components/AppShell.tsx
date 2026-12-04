import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import HomeIcon from '@mui/icons-material/Home';
import LocalDiningIcon from '@mui/icons-material/LocalDining';
import CasinoIcon from '@mui/icons-material/Casino';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import MenuIcon from '@mui/icons-material/Menu';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import SearchIcon from '@mui/icons-material/Search';
import StorageIcon from '@mui/icons-material/Storage';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Badge from '@mui/material/Badge';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import MuiDrawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import OutlinedInput from '@mui/material/OutlinedInput';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useState } from 'react';
import logo from '../assets/logo.svg';
import {
    NavLink,
    useNavigate
} from "react-router-dom";
import { TextContextComponent } from '../common/context/TextContextProvider';
import pkg from '../../package.json';
import { AccountCircle } from '@mui/icons-material';
import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import { styled } from '@mui/material/styles';
import { Footer } from '../common/components/Footer';
import { getMyRecipes, getRecipeCount } from '../api/recipes';
import { RecipeCountContext } from '../context/RecipeCountContext';
import { useAuth } from '../context/AuthContext';
import { ErrorNotificationProvider } from '../components/ErrorNotification';
import { ApiErrorBoundary } from '../components/ApiErrorBoundary';
import { AuthButton } from '../components/AuthButton';

const drawerWidth = 240;

const Main = styled('main', { shouldForwardProp: (prop) => prop !== 'open' })<{ open: boolean }>(
    ({ theme, open }) => ({
        flexGrow: 1,
        // AppBar is fixed (64px tall) — keep content below it instead of hidden behind the header
        padding: `${theme.spacing(8)} ${theme.spacing(3)} ${theme.spacing(3)} ${theme.spacing(3)}`,
        transition: theme.transitions.create('margin', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.leavingScreen,
        }),
        marginLeft: `${drawerWidth}px`,
        ...(!open && {
            transition: theme.transitions.create('margin', {
                easing: theme.transitions.easing.easeOut,
                duration: theme.transitions.duration.enteringScreen,
            }),
            marginLeft: 0,
        }),
    }),
);

const StyledAppBar = styled(AppBar, {
    shouldForwardProp: (prop) => prop !== 'open',
})<{ open: boolean }>(({ theme, open }) => ({
    transition: theme.transitions.create(['margin', 'width'], {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.leavingScreen,
    }),
    ...(open && {
        width: `calc(100% - ${drawerWidth}px)`,
        marginLeft: `${drawerWidth}px`,
        transition: theme.transitions.create(['margin', 'width'], {
            easing: theme.transitions.easing.easeOut,
            duration: theme.transitions.duration.enteringScreen,
        }),
    }),
}));

const StyledDrawerHeader = styled('div')(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(0, 1),
    // necessary for content to be below app bar
    ...theme.mixins.toolbar,
    justifyContent: 'flex-end',
}));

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

interface AppShellProps {
    children: React.ReactNode;
}

function DrawerHeader(props: { handleDrawerClose: () => void }) {
    return (
        <StyledDrawerHeader>
            <div style={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
                <img src={logo} alt="Recipes Manager Logo" style={{ height: '32px', marginRight: '16px' }} />
                <Typography variant="h6" color="inherit">
                    <TextContextComponent value='appName' />
                </Typography>
            </div>
            <IconButton onClick={props.handleDrawerClose} >
                {theme.direction === 'ltr' ? <ChevronLeftIcon /> : <ChevronRightIcon />}
            </IconButton>
        </StyledDrawerHeader>
    );
}

function DrawerList(props: { numRecipes: number; personalNumRecipes: number }) {
    const selectedItem = (hashName: string) => {
        return window.location.hash === hashName;
    };

    return (
        <List>
            <NavLink to="/recipes" style={{ color: '#505050', textDecoration: 'none' }}>
                <ListItemButton key="All Recipes" selected={selectedItem('#/recipes')}>
                    <ListItemIcon>
                        <FormatListBulletedIcon style={{ color: '#505050' }} />
                    </ListItemIcon>
                    <ListItemText primary="All Recipes" />
                </ListItemButton>
            </NavLink>
            <NavLink to="/rand" style={{ color: '#505050', textDecoration: 'none' }}>
                <ListItemButton key="Random Recipes" selected={selectedItem('#/rand')}>
                    <ListItemIcon>
                        <CasinoIcon style={{ color: '#505050' }} />
                    </ListItemIcon>
                    <ListItemText primary="Random Recipes" />
                </ListItemButton>
            </NavLink>
            <Divider />
            <NavLink to="/my-recipes" style={{ color: '#505050', textDecoration: 'none' }}>
                <ListItemButton key="My Recipes" selected={selectedItem('#/my-recipes')}>
                    <ListItemIcon>
                        <LocalDiningIcon style={{ color: '#505050' }} />
                    </ListItemIcon>
                    <Badge badgeContent={props.personalNumRecipes} color="secondary">
                        <ListItemText primary="My Recipes      " />
                    </Badge>
                </ListItemButton>
            </NavLink>
            <NavLink to="/add" style={{ color: '#505050', textDecoration: 'none' }}>
                <ListItemButton key="Add Recipes" selected={selectedItem('#/add')}>
                    <ListItemIcon>
                        <AddCircleIcon style={{ color: '#505050' }} />
                    </ListItemIcon>
                    <ListItemText primary="Add Recipes" />
                </ListItemButton>
            </NavLink>
            <NavLink to="/account/sources" style={{ color: '#505050', textDecoration: 'none' }}>
                <ListItemButton key="MySources" selected={selectedItem('#/account/sources')}>
                    <ListItemIcon><StorageIcon style={{ color: '#505050' }} /></ListItemIcon>
                    <ListItemText primary="My Recipe Sources" />
                </ListItemButton>
            </NavLink>
            <Divider />
            <NavLink to="/news" style={{ color: '#505050', textDecoration: 'none' }}>
                <ListItemButton key="News" selected={selectedItem('#/news')}>
                    <ListItemIcon><HomeIcon style={{ color: '#505050' }} /></ListItemIcon>
                    <ListItemText primary="News" />
                </ListItemButton>
            </NavLink>
            <p />
            <Divider variant='middle' />
            <div style={{ textAlign: 'center' }} >
                <a
                    href="https://github.com/ottenwbe/recipes-manager-ui"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#505050', textDecoration: 'none' }}
                >
                    {pkg.version}
                </a>
            </div>
        </List>
    );
}

function AppHeader(props: { open: boolean; onDrawerOpen: () => void }) {
    const [searchTerm, setSearchTerm] = useState("");
    const navigate = useNavigate();
    const { isAuthenticated, isKeycloakEnabled, loading } = useAuth();
    // Only treat as signed in once the status has loaded (dev mode counts as signed in)
    const signedIn = !loading && (!isKeycloakEnabled() || isAuthenticated());

    const handleSearchClick = () => {
        navigate({
            pathname: '/recipes',
            search: searchTerm !== '' ? '?search=' + searchTerm : ''
        });
    };

    const handleSearchTermChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            handleSearchClick();
        }
    };

    return (
        <div className="RecipesRouterMenu">
            <ThemeProvider theme={theme}>
                <StyledAppBar open={props.open} style={{ backgroundColor: "#2196f3" }} position="fixed">
                    <Toolbar>
                        {props.open ? '' : <IconButton
                            color="inherit"
                            aria-label="Menu"
                            onClick={props.onDrawerOpen}>
                            <MenuIcon />
                        </IconButton>}
                        <img src={logo} alt="Recipes Manager Logo" style={{ height: '32px', marginRight: '16px' }} />
                        <div style={{ flexGrow: 1, }} />
                        <OutlinedInput
                            fullWidth
                            id="search-input"
                            placeholder="Search for recipes"
                            onChange={handleSearchTermChange}
                            onKeyDown={handleKeyDown}
                            sx={{ mx: 2, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 2,
                                 '& fieldset': { border: 'none' }, color: 'inherit',
                                 '& input::placeholder': { color: 'rgba(255,255,255,0.7)' } }}
                            endAdornment={
                                <InputAdornment position="end">
                                    <IconButton onClick={handleSearchClick} sx={{ color: 'inherit' }}>
                                        <SearchIcon />
                                    </IconButton>
                                </InputAdornment>
                            }
                        />
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <AuthButton />
                            <Tooltip title={signedIn ? 'Account — signed in' : 'Account — signed out'}>
                                <IconButton
                                    component={NavLink}
                                    to="/account"
                                    aria-label="Account"
                                    sx={{
                                        color: signedIn ? 'success.light' : 'rgba(255,255,255,0.85)',
                                        border: '1px solid',
                                        borderColor: signedIn ? 'success.light' : 'rgba(255,255,255,0.4)',
                                        borderRadius: '50%',
                                    }}
                                >
                                    <AccountCircle />
                                </IconButton>
                            </Tooltip>
                        </Box>
                    </Toolbar>
                </StyledAppBar>
            </ThemeProvider>
        </div>
    );
}

function AppDrawer(props: { open: boolean; numRecipes: number; personalNumRecipes: number; onClose: () => void }) {
    return (
        <MuiDrawer
            variant="persistent"
            anchor="left"
            open={props.open}
            onClose={props.onClose}
            sx={{
                width: drawerWidth,
                flexShrink: 0,
                '& .MuiDrawer-paper': {
                    width: drawerWidth,
                    boxSizing: 'border-box',
                },
            }}
        >
            <DrawerHeader handleDrawerClose={props.onClose} />
            <Divider />
            <DrawerList numRecipes={props.numRecipes} personalNumRecipes={props.personalNumRecipes} />
        </MuiDrawer>
    );
}

export function AppShell({ children }: AppShellProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [numRecipes, setNumRecipes] = useState(0);
    const [personalNumRecipes, setPersonalNumRecipes] = useState(0);

    const fetchRecipeCount = useCallback(async () => {
        try {
            const count = await getRecipeCount();
            setNumRecipes(count);
        } catch (error) {
            console.error('Failed to fetch recipe count:', error);
            setNumRecipes(0);
        }
    }, []);

    const fetchPersonalNumRecipes = useCallback(async () => {
        try {
            const myRecipes = await getMyRecipes();
            setPersonalNumRecipes(myRecipes.length);
        } catch (error) {
            console.error('Failed to fetch personal recipe count:', error);
            setPersonalNumRecipes(0);
        }
    }, []);

    // Fetch recipe count only once on mount
    useEffect(() => {
        fetchRecipeCount();
    }, [fetchRecipeCount]);

    // Fetch personal recipe count only once on mount (badge on "My Recipes")
    useEffect(() => {
        fetchPersonalNumRecipes();
    }, [fetchPersonalNumRecipes]);

    const handleDrawerOpen = useCallback(() => {
        setMenuOpen(true);
    }, []);

    const handleDrawerClose = useCallback(() => {
        setMenuOpen(false);
    }, []);

    return (
        <ThemeProvider theme={theme}>
            <ErrorNotificationProvider>
                <RecipeCountContext.Provider value={{ count: numRecipes, refresh: fetchRecipeCount }}>
                    <AppDrawer open={menuOpen} numRecipes={numRecipes} personalNumRecipes={personalNumRecipes} onClose={handleDrawerClose} />
                    <AppHeader open={menuOpen} onDrawerOpen={handleDrawerOpen} />
                    <Container maxWidth="xl">
                        <Main open={menuOpen}>
                            <ApiErrorBoundary>
                                {children}
                            </ApiErrorBoundary>
                        </Main>
                        <Footer />
                    </Container>
                </RecipeCountContext.Provider>
            </ErrorNotificationProvider>
        </ThemeProvider>
    );
}
