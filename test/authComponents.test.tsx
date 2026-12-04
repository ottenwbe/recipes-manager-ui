/**
 * Unit tests for auth-aware components
 *
 * Tests AuthButton, AuthMenuItem, AuthStatusIndicator, ApiErrorBoundary, ErrorNotification
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import { AuthButton } from '../src/components/AuthButton';
import { AuthMenuItem } from '../src/components/AuthMenuItem';
import { AuthStatusIndicator } from '../src/components/AuthStatusIndicator';
import { ApiErrorBoundary } from '../src/components/ApiErrorBoundary';
import { ErrorNotificationProvider, useErrorNotification } from '../src/components/ErrorNotification';
import MenuList from '@mui/material/MenuList';

// ============================================================================
// Tests
// ============================================================================

describe('AuthButton', () => {
  it('should render without errors', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <AuthButton />
        </AuthProvider>
      </MemoryRouter>
    );
    
    // Just check it renders a button
    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
  });
});

describe('ProtectedRoute auth status failures', () => {
  it('does not expose protected content when auth status cannot be fetched', async () => {
    const fetchDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true,
      writable: true,
      value: jest.fn().mockRejectedValue(new Error('backend unavailable')),
    });
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={['/private']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/private"
              element={<ProtectedRoute><div>Private content</div></ProtectedRoute>}
            />
            <Route path="/login" element={<div>Login required</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('Login required')).toBeInTheDocument());
    expect(screen.queryByText('Private content')).not.toBeInTheDocument();

    if (fetchDescriptor) {
      Object.defineProperty(globalThis, 'fetch', fetchDescriptor);
    } else {
      Reflect.deleteProperty(globalThis, 'fetch');
    }
    consoleSpy.mockRestore();
  });
});

describe('AuthMenuItem', () => {
  it('should render without errors when wrapped properly', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <MenuList>
            <AuthMenuItem />
          </MenuList>
        </AuthProvider>
      </MemoryRouter>
    );
    
    // Should render some content
    expect(screen.getByRole('menuitem')).toBeInTheDocument();
  });
});

describe('AuthStatusIndicator', () => {
  it('should render without errors', () => {
    render(
      <AuthProvider>
        <AuthStatusIndicator showChip={true} />
      </AuthProvider>
    );
    
    // Should render a Chip - the actual text will depend on auth state
    // In loading state, it shows "Loading..."
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('should return null when showChip is false', () => {
    const { container } = render(
      <AuthProvider>
        <AuthStatusIndicator showChip={false} />
      </AuthProvider>
    );
    
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ApiErrorBoundary', () => {
  it('should render children when no error', () => {
    render(
      <ApiErrorBoundary>
        <div>Test Content</div>
      </ApiErrorBoundary>
    );
    
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('should catch and display error when child throws', () => {
    const ErrorComponent = () => {
      throw new Error('API Error: 401 Unauthorized');
    };
    
    render(
      <ApiErrorBoundary>
        <ErrorComponent />
      </ApiErrorBoundary>
    );
    
    expect(screen.getByText(/Authentication required/i)).toBeInTheDocument();
    expect(screen.getByText('Try Again')).toBeInTheDocument();
  });

  it('should display network error message', () => {
    const ErrorComponent = () => {
      throw new Error('Network error');
    };
    
    render(
      <ApiErrorBoundary>
        <ErrorComponent />
      </ApiErrorBoundary>
    );
    
    expect(screen.getByText(/Network error/i)).toBeInTheDocument();
  });

  it('should display server error message', () => {
    const ErrorComponent = () => {
      throw new Error('HTTP 500: Internal Server Error');
    };
    
    render(
      <ApiErrorBoundary>
        <ErrorComponent />
      </ApiErrorBoundary>
    );
    
    expect(screen.getByText(/server error/i)).toBeInTheDocument();
  });

  it('should display custom fallback when provided', () => {
    const ErrorComponent = () => {
      throw new Error('Test error');
    };
    
    render(
      <ApiErrorBoundary fallback={<div>Custom Error</div>}>
        <ErrorComponent />
      </ApiErrorBoundary>
    );
    
    expect(screen.getByText('Custom Error')).toBeInTheDocument();
  });
});

describe('ErrorNotification', () => {
  it('should provide showError function via useErrorNotification hook', () => {
    let showError: ((message: string) => void) | null = null;
    
    const TestComponent = () => {
      const { showError: hookShowError } = useErrorNotification();
      showError = hookShowError;
      return <div>Test</div>;
    };
    
    render(
      <ErrorNotificationProvider>
        <TestComponent />
      </ErrorNotificationProvider>
    );
    
    expect(showError).toBeDefined();
    expect(typeof showError).toBe('function');
  });

  it('should display error notification when showError is called', async () => {
    const TestComponent = () => {
      const { showError } = useErrorNotification();
      return <button onClick={() => showError('Test error message')}>Show Error</button>;
    };
    
    render(
      <ErrorNotificationProvider>
        <TestComponent />
      </ErrorNotificationProvider>
    );
    
    fireEvent.click(screen.getByText('Show Error'));
    
    // Notification should appear
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(screen.getByText('Test error message')).toBeInTheDocument();
  });

  it('should display success notification when showSuccess is called', async () => {
    const TestComponent = () => {
      const { showSuccess } = useErrorNotification();
      return <button onClick={() => showSuccess('Success message')}>Show Success</button>;
    };
    
    render(
      <ErrorNotificationProvider>
        <TestComponent />
      </ErrorNotificationProvider>
    );
    
    fireEvent.click(screen.getByText('Show Success'));
    
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(screen.getByText('Success message')).toBeInTheDocument();
  });
});
