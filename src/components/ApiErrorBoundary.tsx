import { Component, ErrorInfo, ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';

interface Props {
  children: ReactNode;
  onReset?: () => void;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * ApiErrorBoundary - Catches and displays API-related errors
 * 
 * Provides a user-friendly error message for API failures (401, 403, 500, etc.)
 * Can be used to wrap specific components or entire route sections.
 */
export class ApiErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('API Error caught by boundary:', error, errorInfo);
  }

  private getErrorMessage(error: Error | null): string {
    if (!error) {
      return 'An unexpected error occurred';
    }

    const message = error.message.toLowerCase();
    
    if (message.includes('401')) {
      return 'Authentication required. Please log in to continue.';
    }
    if (message.includes('403')) {
      return 'You do not have permission to perform this action.';
    }
    if (message.includes('404')) {
      return 'The requested resource was not found.';
    }
    if (message.includes('500') || message.includes('server')) {
      return 'A server error occurred. Please try again later.';
    }
    if (message.includes('network')) {
      return 'Network error. Please check your connection.';
    }
    if (message.includes('timeout')) {
      return 'Request timeout. Please try again.';
    }

    return error.message || 'An unexpected error occurred';
  }

  private handleRetry = () => {
    if (this.props.onReset) {
      this.props.onReset();
    }
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return <>{this.props.fallback}</>;
      }

      return (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={this.handleRetry}
            >
              Try Again
            </Button>
          }
        >
          {this.getErrorMessage(this.state.error)}
        </Alert>
      );
    }

    return <>{this.props.children}</>;
  }
}

export default ApiErrorBoundary;
