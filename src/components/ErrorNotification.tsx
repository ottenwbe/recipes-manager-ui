import { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';

interface ErrorNotificationContextType {
  showError: (message: string, duration?: number) => void;
  showSuccess: (message: string, duration?: number) => void;
  showWarning: (message: string, duration?: number) => void;
  showInfo: (message: string, duration?: number) => void;
  hideNotification: () => void;
}

const ErrorNotificationContext = createContext<ErrorNotificationContextType | undefined>(undefined);

interface Notification {
  open: boolean;
  message: string;
  severity: 'error' | 'success' | 'warning' | 'info';
}

interface ErrorNotificationProviderProps {
  children: ReactNode;
}

/**
 * ErrorNotificationProvider - Provides global notification system
 * 
 * Centralized error and message notification system for the application.
 * Wrap your app with this provider to enable notifications anywhere.
 */
export function ErrorNotificationProvider({ children }: ErrorNotificationProviderProps) {
  const [notification, setNotification] = useState<Notification>({
    open: false,
    message: '',
    severity: 'error'
  });

  const showNotification = useCallback((
    message: string, 
    severity: 'error' | 'success' | 'warning' | 'info' = 'error',
    duration: number = 6000
  ) => {
    setNotification({ open: true, message, severity });
    
    // Auto-hide after duration (unless duration is 0 or negative)
    if (duration > 0) {
      setTimeout(() => {
        setNotification(prev => ({ ...prev, open: false }));
      }, duration);
    }
  }, []);

  const hideNotification = useCallback(() => {
    setNotification(prev => ({ ...prev, open: false }));
  }, []);

  const showError = useCallback((message: string, duration?: number) => {
    showNotification(message, 'error', duration);
  }, [showNotification]);

  const showSuccess = useCallback((message: string, duration?: number) => {
    showNotification(message, 'success', duration);
  }, [showNotification]);

  const showWarning = useCallback((message: string, duration?: number) => {
    showNotification(message, 'warning', duration);
  }, [showNotification]);

  const showInfo = useCallback((message: string, duration?: number) => {
    showNotification(message, 'info', duration);
  }, [showNotification]);

  const contextValue: ErrorNotificationContextType = {
    showError,
    showSuccess,
    showWarning,
    showInfo,
    hideNotification
  };

  return (
    <ErrorNotificationContext.Provider value={contextValue}>
      {children}
      <Snackbar
        open={notification.open}
        autoHideDuration={notification.severity === 'error' ? 10000 : 6000}
        onClose={hideNotification}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ minWidth: '300px' }}
      >
        <Alert
          onClose={hideNotification}
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </ErrorNotificationContext.Provider>
  );
}

/**
 * useErrorNotification - Hook to access the notification system
 * 
 * Usage:
 * const { showError, showSuccess } = useErrorNotification();
 * showError('Failed to load data');
 * showSuccess('Data saved successfully');
 */
export function useErrorNotification(): ErrorNotificationContextType {
  const context = useContext(ErrorNotificationContext);
  if (!context) {
    throw new Error('useErrorNotification must be used within an ErrorNotificationProvider');
  }
  return context;
}

export default ErrorNotificationProvider;
