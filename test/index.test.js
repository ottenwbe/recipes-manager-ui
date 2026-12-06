
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/common/components/App';

jest.mock('../src/features/recipes/Recipes', () => {
  const React = jest.requireActual('react');
  const { useParams } = jest.requireActual('react-router-dom');

  return {
    Recipes: () => {
      const { recipe } = useParams();
      return React.createElement('div', null, recipe ? `Recipe ${recipe}` : 'Recipes page');
    },
  };
});

jest.mock('../src/features/recipes/RandomRecipe', () => {
  const React = jest.requireActual('react');

  return {
    RandomRecipe: () => React.createElement('div', null, 'Random recipe page'),
  };
});

const originalFetch = global.fetch;

function startAt(path) {
  window.history.replaceState(null, '', `/#${path}`);
}

/**
 * Mock the backend: authenticated session for /auth/status, bare number 0
 * (recipe count) for everything else.
 */
function mockFetch({ authenticated = true } = {}) {
  global.fetch = jest.fn((url) => {
    if (String(url).includes('/auth/status')) {
      return Promise.resolve({
        json: () =>
          Promise.resolve({ keycloakEnabled: true, authenticated, accountId: authenticated ? 'test-user' : null }),
      });
    }
    return Promise.resolve({
      json: () => Promise.resolve(0),
      text: () => Promise.resolve('0'),
    });
  });
}

beforeEach(() => {
  mockFetch();
});

afterEach(() => {
  global.fetch = originalFetch;
  window.history.replaceState(null, '', '/');
});

it('redirects the root route to the recipes page', async () => {
  startAt('/');

  render(<App />);

  expect(await screen.findByText('Recipes page')).toBeInTheDocument();
});

it('renders the recipe detail route', async () => {
  startAt('/recipes/42');

  render(<App />);

  expect(await screen.findByText('Recipe 42')).toBeInTheDocument();
});

it('navigates to search results when Enter is pressed', async () => {
  startAt('/recipes');
  const user = userEvent.setup();

  render(<App />);

  await user.type(screen.getByRole('textbox'), 'tomato');
  await user.keyboard('{Enter}');

  expect(window.location.hash).toBe('#/recipes?search=tomato');
});

it('redirects unauthenticated users from protected routes to the login page', async () => {
  mockFetch({ authenticated: false });
  startAt('/recipes/42');

  render(<App />);

  await waitFor(() => {
    expect(window.location.hash).toBe('#/login?returnTo=%2Frecipes%2F42');
  });
});