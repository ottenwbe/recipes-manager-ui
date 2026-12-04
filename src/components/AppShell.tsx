import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import HomeIcon from '@mui/icons-material/Home';
import LocalDiningIcon from '@mui/icons-material/LocalDining';
import CasinoIcon from '@mui/icons-material/Casino';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import MenuIcon from '@mui/icons-material/Menu';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import SearchIcon from '@mui/icons-material/Search';
import StorageIcon from '@mui/icons-material/Storage';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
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
import { useCallback, useEffect, useState, useMemo } from 'react';
import logo from '../assets/logo.svg';
import {
    NavLink,
    useNavigate,
    useLocation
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
import { ThemeToggle } from './ThemeToggle';
import { ThemeProvider as AppThemeProvider, useAppTheme } from '../context/ThemeContext';
import { getTheme } from '../theme';

const drawerWidth = 240;

const Main = styled('main', { shouldForwardProp: (prop) => prop !== 'open' })<{ open: boolean }>(
    ({ theme, open }) => ({
        flexGrow: 1,
        // AppBar is fixed (64px tall) — keep content below it instead of hidden behind the header
        padding: `${theme.spacing(8)} ${theme.spacing(3)} ${theme.spacing(3)} ${theme.spacing(3)}`,
        backgroundColor: theme.palette.background.default,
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
                <ChevronLeftIcon />
            </IconButton>
        </StyledDrawerHeader>
    );
}

function DrawerList(props: { numRecipes: number; personalNumRecipes: number }) {
    const location = useLocation();
    const selectedItem = (path: string) => {
        return location.pathname === path;
    };

    return (
        <List sx={{ color: (theme) => theme.palette.text.primary }}>
            <NavLink to="/recipes" style={{ textDecoration: 'none', color: 'inherit' }}>
                <ListItemButton key="All Recipes" selected={selectedItem('/recipes')}>
                    <ListItemIcon>
                        <FormatListBulletedIcon />
                    </ListItemIcon>
                    <ListItemText primary="All Recipes" />
                </ListItemButton>
            </NavLink>
            <NavLink to="/rand" style={{ textDecoration: 'none', color: 'inherit' }}>
                <ListItemButton key="Random Recipes" selected={selectedItem('/rand')}>
                    <ListItemIcon>
                        <CasinoIcon />
                    </ListItemIcon>
                    <ListItemText primary="Random Recipes" />
                </ListItemButton>
            </NavLink>
            <Divider />
            <NavLink to="/my-recipes" style={{ textDecoration: 'none', color: 'inherit' }}>
                <ListItemButton key="My Recipes" selected={selectedItem('/my-recipes')}>
                    <ListItemIcon>
                        <LocalDiningIcon />
                    </ListItemIcon>
                    <Badge badgeContent={props.personalNumRecipes} color="secondary">
                        <ListItemText primary="My Recipes      " />
                    </Badge>
                </ListItemButton>
            </NavLink>
            <NavLink to="/add" style={{ textDecoration: 'none', color: 'inherit' }}>
                <ListItemButton key="Add Recipes" selected={selectedItem('/add')}>
                    <ListItemIcon>
                        <AddCircleIcon />
                    </ListItemIcon>
                    <ListItemText primary="Add Recipes" />
                </ListItemButton>
            </NavLink>
            <NavLink to="/account/sources" style={{ textDecoration: 'none', color: 'inherit' }}>
                <ListItemButton key="MySources" selected={selectedItem('/account/sources')}>
                    <ListItemIcon><StorageIcon /></ListItemIcon>
                    <ListItemText primary="My Recipe Sources" />
                </ListItemButton>
            </NavLink>
            <Divider />
            <NavLink to="/news" style={{ textDecoration: 'none', color: 'inherit' }}>
                <ListItemButton key="News" selected={selectedItem('/news')}>
                    <ListItemIcon><HomeIcon /></ListItemIcon>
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
                    style={{ color: 'inherit', textDecoration: 'none' }}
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
            <StyledAppBar open={props.open} position="fixed">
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
                        sx={{ 
                          mx: 2, 
                          backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.05)',
                          borderRadius: 2,
                          '& fieldset': { border: 'none' }, 
                          color: 'inherit',
                          '& input::placeholder': { color: (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.5)' }
                        }}
                        endAdornment={
                            <InputAdornment position="end">
                                <IconButton onClick={handleSearchClick} sx={{ color: 'inherit' }}>
                                    <SearchIcon />
                                </IconButton>
                            </InputAdornment>
                        }
                    />
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ThemeToggle />
                        <AuthButton color='inherit' />
                        <Tooltip title={signedIn ? 'Account — signed in' : 'Account — signed out'}>
                            <IconButton
                                component={NavLink}
                                to="/account"
                                aria-label="Account"
                                sx={{
                                    color: signedIn ? 'success.light' : (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.85)',
                                    border: '1px solid',
                                    borderColor: signedIn ? 'success.light' : (theme) => theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)',
                                    borderRadius: '50%',
                                }}
                            >
                                <AccountCircle />
                            </IconButton>
                        </Tooltip>
                    </Box>
                </Toolbar>
            </StyledAppBar>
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

// Theme wrapper component to connect context with MUI theme
function ThemeWrapper({ children }: { children: React.ReactNode }) {
    const { currentMode } = useAppTheme();
    const muiTheme = useMemo(() => getTheme(currentMode), [currentMode]);
    
    return (
        <MuiThemeProvider theme={muiTheme}>
            {children}
        </MuiThemeProvider>
    );
}

// Helper component to access theme from context for AppShell
function AppShellWithTheme({ children }: AppShellProps) {
    return (
        <AppThemeProvider>
            <ThemeWrapper>
                <AppShellInner children={children} />
            </ThemeWrapper>
        </AppThemeProvider>
    );
}

function AppShellInner({ children }: AppShellProps) {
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
        <ErrorNotificationProvider>
            <RecipeCountContext.Provider value={{ count: numRecipes, personalCount: personalNumRecipes, refresh: fetchRecipeCount, refreshPersonal: fetchPersonalNumRecipes }}>
                <AppDrawer open={menuOpen} numRecipes={numRecipes} personalNumRecipes={personalNumRecipes} onClose={handleDrawerClose} />
                <AppHeader open={menuOpen} onDrawerOpen={handleDrawerOpen} />
                <Container maxWidth="xl" sx={{ color: (theme) => theme.palette.text.primary }}>
                    <Main open={menuOpen}>
                        <ApiErrorBoundary>
                            {children}
                        </ApiErrorBoundary>
                    </Main>
                    <Footer />
                </Container>
            </RecipeCountContext.Provider>
        </ErrorNotificationProvider>
    );
}

// Export the themed version
export function AppShell({ children }: AppShellProps) {
    return <AppShellWithTheme children={children} />;
}

export default AppShell;
