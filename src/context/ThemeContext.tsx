import React, { createContext, useContext, useEffect, useState, useMemo, ReactNode } from 'react';

type ThemePreference = 'light' | 'dark' | 'system';
type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  preference: ThemePreference;
  currentMode: ThemeMode;
  toggleTheme: () => void;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = '@recipes-manager/theme-preference';

const getSystemPreference = (): ThemeMode => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
};

const getInitialPreference = (): ThemePreference => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && ['light', 'dark', 'system'].includes(stored)) {
      return stored as ThemePreference;
    }
  }
  return 'system';
};

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [preference, setPreference] = useState<ThemePreference>(getInitialPreference);
  const [systemMode, setSystemMode] = useState<ThemeMode>(getSystemPreference);

  // Listen for system preference changes
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = (e: MediaQueryListEvent) => setSystemMode(e.matches ? 'dark' : 'light');
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    }
    return undefined;
  }, []);

  // Persist preference to localStorage and update data-theme attribute
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, preference);
      // Update data-theme attribute on html element
      const htmlElement = document.documentElement;
      if (preference === 'system') {
        htmlElement.setAttribute('data-theme', systemMode);
      } else {
        htmlElement.setAttribute('data-theme', preference);
      }
    }
  }, [preference, systemMode]);

  // Initialize data-theme attribute on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const htmlElement = document.documentElement;
      const currentTheme = preference === 'system' ? systemMode : preference;
      htmlElement.setAttribute('data-theme', currentTheme);
    }
  }, []);

  const currentMode: ThemeMode = useMemo(() => {
    if (preference === 'system') {
      return systemMode;
    }
    return preference;
  }, [preference, systemMode]);

  const toggleTheme = () => {
    const nextMode: ThemeMode = currentMode === 'light' ? 'dark' : 'light';
    setPreference(nextMode);
  };

  const handleSetPreference = (newPreference: ThemePreference) => {
    setPreference(newPreference);
  };

  const value: ThemeContextType = {
    preference,
    currentMode,
    toggleTheme,
    setPreference: handleSetPreference,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useAppTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within a ThemeProvider');
  }
  return context;
};

export type { ThemePreference, ThemeMode };
