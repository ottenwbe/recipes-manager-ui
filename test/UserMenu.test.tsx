/**
 * Tests for the header UserMenu component.
 *
 * Design: design/FEATURE_USER_MENU.md
 *
 * Note on logout: AuthContext.logout() redirects by assigning
 * window.location.href. jsdom >= 21 does not allow stubbing window.location
 * (the property is non-configurable) and refuses navigation, so the redirect
 * itself is not asserted here; we assert the backend logout endpoint call.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import { UserMenu } from '../src/components/UserMenu';

const AUTH_STATUS_URL = '/api/v1/auth/status';
const LOGOUT_URL = '/api/v1/auth/keycloak/logout';

/**
 * Mock global.fetch with a configurable auth status. The logout endpoint
 * (and anything else) resolves with an empty JSON body.
 */
function mockFetch(authenticated: boolean) {
    const fetchMock = jest.fn((input: unknown) => {
        const url = String(input);
        if (url.startsWith(AUTH_STATUS_URL)) {
            return Promise.resolve({
                ok: true,
                json: () => Promise.resolve({ keycloakEnabled: true, authenticated }),
            });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    return fetchMock;
}

function renderUserMenu() {
    return render(
        <MemoryRouter initialEntries={['/']}>
            <AuthProvider>
                <Routes>
                    <Route path="/" element={<UserMenu />} />
                    <Route path="/account" element={<div>Account Page</div>} />
                </Routes>
            </AuthProvider>
        </MemoryRouter>
    );
}

async function openMenu() {
    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
    await waitFor(() => expect(screen.getByRole('menu')).toBeInTheDocument());
}

describe('UserMenu', () => {
    it('renders the account trigger button', () => {
        mockFetch(true);
        renderUserMenu();

        expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument();
    });

    it('opens the menu on click and closes it on Escape', async () => {
        mockFetch(true);
        renderUserMenu();

        await openMenu();

        fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    });

    it('shows Logout and My Account when signed in', async () => {
        mockFetch(true);
        renderUserMenu();

        await openMenu();
        await waitFor(() => expect(screen.getByText('Logout')).toBeInTheDocument());

        expect(screen.getByText('My Account')).toBeInTheDocument();
    });

    it('shows only Sign in when signed out', async () => {
        mockFetch(false);
        renderUserMenu();

        await openMenu();
        await waitFor(() => expect(screen.getByText('Sign in')).toBeInTheDocument());

        expect(screen.queryByText('My Account')).not.toBeInTheDocument();
    });

    it('navigates to the account view via My Account', async () => {
        mockFetch(true);
        renderUserMenu();

        await openMenu();
        await waitFor(() => expect(screen.getByText('My Account')).toBeInTheDocument());

        fireEvent.click(screen.getByText('My Account'));
        await waitFor(() => expect(screen.getByText('Account Page')).toBeInTheDocument());
    });

    it('calls the backend logout endpoint on Logout', async () => {
        // jsdom refuses the subsequent navigation ("Not implemented") — swallow
        // the console noise; the endpoint call is what we assert.
        jest.spyOn(console, 'error').mockImplementation(() => {});
        const fetchMock = mockFetch(true);
        renderUserMenu();

        await openMenu();
        await waitFor(() => expect(screen.getByText('Logout')).toBeInTheDocument());

        fireEvent.click(screen.getByText('Logout'));
        await waitFor(() =>
            expect(fetchMock).toHaveBeenCalledWith(
                LOGOUT_URL,
                expect.objectContaining({ method: 'GET' }),
            ),
        );

        jest.restoreAllMocks();
    });
});