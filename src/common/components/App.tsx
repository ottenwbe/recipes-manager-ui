import {
    HashRouter,
    Navigate,
    Route,
    Routes
} from "react-router-dom";
import { Home } from './Home';
import { NotFoundPage } from './NotFoundPage';
import { RecipeForm } from '../../features/recipes/RecipeForm';
import { Recipes } from '../../features/recipes/Recipes';
import { RandomRecipe } from '../../features/recipes/RandomRecipe';
import { AppShell } from '../../components/AppShell';
import { Account } from './Account';
import { AuthProvider } from '../../context/AuthContext';
import { ProtectedRoute, PublicRoute } from '../../components/ProtectedRoute';
import { LoginPage } from '../../pages/LoginPage';
import { AccountSourcesPage } from '../../pages/AccountSourcesPage';
import { OAuthCallbackPage } from '../../pages/OAuthCallbackPage';
import { MyRecipesPage } from '../../pages/MyRecipesPage';
import { NotAuthorizedPage } from '../../pages/NotAuthorizedPage';

function App() {
    return (
        <HashRouter>
            <AuthProvider>
                <AppShell>
                    <Routes>
                        <Route path="/" element={<Navigate to="/recipes" />} />
                        <Route path="/news" element={<Home />} />
                        <Route path="/recipes" element={<Recipes />} />
                        <Route path="/recipes/:recipe" element={<Recipes />} />
                        <Route path="/my-recipes" element={<ProtectedRoute><MyRecipesPage /></ProtectedRoute>} />
                        <Route path="/add" element={<ProtectedRoute><RecipeForm /></ProtectedRoute>} />
                        <Route path="/rand" element={<RandomRecipe />} />
                        <Route path="/src" element={<Navigate to="/account/sources" replace />} />
                        <Route path="/account" element={<Account />} />
                        <Route path="/account/sources" element={<ProtectedRoute><AccountSourcesPage /></ProtectedRoute>} />
                        <Route path="/login" element={<PublicRoute redirectIfAuthenticated="/recipes"><LoginPage /></PublicRoute>} />
                        <Route path="/oauth-callback" element={<OAuthCallbackPage />} />
                        <Route path="/401" element={<NotAuthorizedPage />} />
                        <Route path="/health" element={<div style={{ textAlign: 'center' }}>I am Up</div>} />
                        <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                </AppShell>
            </AuthProvider>
        </HashRouter>
    );
}

export default App;
