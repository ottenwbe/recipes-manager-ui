import {
    HashRouter,
    Navigate,
    Route,
    Routes
} from "react-router-dom";
import { useEffect, useState } from "react";
import { Home } from './Home';
import { NotFoundPage } from './NotFoundPage';
import { Login } from './Login';
import { RecipeForm } from '../../features/recipes/RecipeForm';
import { RandomRecipe, Recipes } from '../../features/recipes/Recipes';
import { Sources } from './Sources';
import { AppShell } from '../../components/AppShell';
import { checkAuthStatus, isAuthenticated, redirectToLogin, type AuthStatus } from './AuthCheck';

function App() {
    const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);

    useEffect(() => {
        let cancelled = false;
        // Check authentication when the app loads
        checkAuthStatus()
            .then((status) => {
                if (!cancelled) {
                    setAuthStatus(status);
                }
            })
            .catch(() => {
                // Fail closed if the auth status cannot be determined
                if (!cancelled) {
                    setAuthStatus({ keycloakEnabled: true, authenticated: false });
                }
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const checkedAuth = authStatus !== null;
    const isAuth = authStatus ? isAuthenticated(authStatus) : false;

    // If we haven't checked auth yet, show loading
    if (!checkedAuth) {
        return <div style={{ textAlign: 'center', padding: '50px' }}>Loading...</div>;
    }

    // If not authenticated, show login page
    if (!isAuth) {
        return (
            <HashRouter>
                <Routes>
                    <Route path="*" element={<Login onLogin={redirectToLogin} />} />
                </Routes>
            </HashRouter>
        );
    }

    // If authenticated, show the main app
    return (
        <HashRouter>
            <AppShell>
                <Routes>
                    <Route path="/" element={<Navigate to="/recipes" />} />
                    <Route path="/news" element={<Home />} />
                    <Route path="/recipes" element={<Recipes />} />
                    <Route path="/recipes/:recipe" element={<Recipes />} />
                    <Route path="/add" element={<RecipeForm />} />
                    <Route path="/rand" element={<RandomRecipe />} />
                    <Route path="/src" element={<Sources />} />
                    <Route path="/login" element={<Navigate to="/recipes" />} />
                    <Route path="/health" element={<div style={{ textAlign: 'center' }}>I am Up</div>} />
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </AppShell>
        </HashRouter>
    );
}

export default App;
