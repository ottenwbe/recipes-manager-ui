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
import { SignUpPage } from '../../pages/signup';
import { AccountSourcesPage } from '../../pages/AccountSourcesPage';
import { OAuthCallbackPage } from '../../pages/OAuthCallbackPage';
import { MyRecipesPage } from '../../pages/MyRecipesPage';
import { NotAuthorizedPage } from '../../pages/NotAuthorizedPage';

function App() {
    return (
        <HashRouter>
            <AuthProvider>
                <Routes>
                    {/* Public routes - no AppShell (no header/menu/footer) */}
                    <Route path="/login" element={<PublicRoute redirectIfAuthenticated="/recipes"><LoginPage /></PublicRoute>} />
                    <Route path="/signup" element={<PublicRoute redirectIfAuthenticated="/recipes"><SignUpPage /></PublicRoute>} />
                    <Route path="/oauth-callback" element={<OAuthCallbackPage />} />
                    <Route path="/401" element={<NotAuthorizedPage />} />
                    <Route path="/health" element={<div style={{ textAlign: 'center' }}>I am Up</div>} />
                    
                    {/* Phase 1: All other routes require authentication AND show AppShell */}
                    <Route path="/*" element={
                        <AppShell>
                            <Routes>
                                <Route index element={<ProtectedRoute><Navigate to="/recipes" /></ProtectedRoute>} />
                                <Route path="news" element={<ProtectedRoute><Home /></ProtectedRoute>} />
                                <Route path="recipes" element={<ProtectedRoute><Recipes /></ProtectedRoute>} />
                                <Route path="recipes/:recipe" element={<ProtectedRoute><Recipes /></ProtectedRoute>} />
                                <Route path="my-recipes" element={<ProtectedRoute><MyRecipesPage /></ProtectedRoute>} />
                                <Route path="add" element={<ProtectedRoute><RecipeForm /></ProtectedRoute>} />
                                <Route path="rand" element={<ProtectedRoute><RandomRecipe /></ProtectedRoute>} />
                                <Route path="src" element={<ProtectedRoute><Navigate to="/account/sources" replace /></ProtectedRoute>} />
                                <Route path="account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
                                <Route path="account/sources" element={<ProtectedRoute><AccountSourcesPage /></ProtectedRoute>} />
                                <Route path="*" element={<ProtectedRoute><NotFoundPage /></ProtectedRoute>} />
                            </Routes>
                        </AppShell>
                    } />
                </Routes>
            </AuthProvider>
        </HashRouter>
    );
}

export default App;
