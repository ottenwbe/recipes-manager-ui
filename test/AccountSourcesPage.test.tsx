/**
 * Unit tests for AccountSourcesPage component
 *
 * Tests account-specific sources page rendering and functionality
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AccountSourcesPage } from '../src/pages/AccountSourcesPage';
import { AuthProvider } from '../src/context/AuthContext';

// ============================================================================
// Mock the sources API module
// ============================================================================

jest.mock('../src/api/sources', () => ({
  getAccountSources: jest.fn().mockImplementation(() => 
    Promise.resolve({ sources: [] })
  ),
  syncAccountSource: jest.fn().mockResolvedValue({}),
  deleteAccountSource: jest.fn().mockResolvedValue({}),
  connectAccountSource: jest.fn().mockResolvedValue({}),
  createAccountSource: jest.fn().mockResolvedValue({ id: 'new-source' }),
}));

// ============================================================================
// Tests
// ============================================================================

beforeEach(() => {
  jest.clearAllMocks();
});

describe('AccountSourcesPage', () => {
  it('should render without errors', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <AccountSourcesPage />
        </AuthProvider>
      </MemoryRouter>
    );
    
    // Should render something - it will show an Alert or the page content
    // Just check that it renders without throwing
    // (waits for the auth status to settle — page shows a spinner while loading)
    expect(await screen.findByText(/Sources|Authentication|Please log in/i)).toBeInTheDocument();
  });

  it('should render with title', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <AccountSourcesPage />
        </AuthProvider>
      </MemoryRouter>
    );
    
    // Either "My Recipe Sources" or "Authentication is disabled" or "Please log in"
    expect(await screen.findByText(/Sources|Authentication|Please log in/i)).toBeInTheDocument();
  });
});
