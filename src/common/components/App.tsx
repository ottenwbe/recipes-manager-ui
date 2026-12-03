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
import { Sources } from './Sources';
import { AppShell } from '../../components/AppShell';
import { Account } from './Account';

function App() {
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
                    <Route path="/account" element={<Account />} />
                    <Route path="/login" element={<Home />} />
                    <Route path="/health" element={<div style={{ textAlign: 'center' }}>I am Up</div>} />
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </AppShell>
        </HashRouter>
    );
}

export default App;
