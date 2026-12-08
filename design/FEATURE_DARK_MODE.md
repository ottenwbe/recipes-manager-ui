# Dark Mode Feature Design Document

## Overview

This document outlines the requirements, design decisions, and implementation plan for adding a user-selectable dark mode theme to the Recipes Manager UI application.

## Background

The Recipes Manager UI currently has:
- Basic CSS variables in `globals.css` that respond to `prefers-color-scheme: dark` media query
- A Material-UI theme defined in `AppShell.tsx` with light theme colors
- No user toggle or persistent preference storage for dark mode
- Inconsistent theming between MUI components and custom CSS

## Goals

1. **User Control**: Provide a toggle to switch between light and dark modes
2. **Persistence**: Save user preference across sessions
3. **System Preference**: Respect OS-level color scheme preferences by default
4. **Consistency**: Ensure all UI elements (MUI components, custom CSS, SVG icons) adapt properly
5. **Accessibility**: Maintain WCAG 2.1 AA compliance in both themes

---

## Requirements

### Functional Requirements

#### FR-001: Theme Toggle
- [ ] Add a theme toggle switch in the app header/app bar
- [ ] Toggle position: Next to the account icon in the top-right corner
- [ ] Icon: Use Material-UI `DarkMode` and `LightMode` icons
- [ ] Visual indicator of current mode (icon + optional label)

#### FR-002: Preference Storage
- [ ] Store user's theme preference in localStorage
- [ ] Key: `@recipes-manager/theme-preference`
- [ ] Values: `"light"`, `"dark"`, `"system"`
- [ ] Default: `"system"` (respect OS preference)

#### FR-003: System Preference Detection
- [ ] Detect OS-level color scheme preference using `window.matchMedia('(prefers-color-scheme: dark)')`
- [ ] React to changes in system preference (listen to media query changes)
- [ ] When preference is "system", automatically switch between light/dark based on OS setting

#### FR-004: Theme Application
- [ ] Apply selected theme to all MUI components via ThemeProvider
- [ ] Synchronize custom CSS variables with MUI theme palette
- [ ] Ensure consistent color scheme across entire application

### Non-Functional Requirements

#### NFR-001: Performance
- Theme switch should complete within 100ms with no layout shift
- No additional network requests for theme switching

#### NFR-002: Accessibility
- Maintain minimum contrast ratio of 4.5:1 for normal text
- Ensure interactive elements have visible focus indicators in both themes
- Test with screen readers (NVDA, VoiceOver)

#### NFR-003: Browser Compatibility
- Support all browsers that support the existing application
- Graceful degradation for browsers without `prefers-color-scheme` support

---

## Design Decisions

### Color Palette

#### Light Theme (Current/Updated)
```css
--primary-main: #1976d2;
--primary-light: #42a5f5;
--primary-dark: #1565c0;
--secondary-main: #9c27b0;
--secondary-light: #ba68c8;
--secondary-dark: #7b1fa2;
--background-default: #f5f5f5;
--background-paper: #ffffff;
--text-primary: rgba(0, 0, 0, 0.87);
--text-secondary: rgba(0, 0, 0, 0.6);
--text-disabled: rgba(0, 0, 0, 0.38);
--divider: rgba(0, 0, 0, 0.12);
--error-main: #d32f2f;
--warning-main: #ed6c02;
--info-main: #0288d1;
--success-main: #2e7d32;
```

#### Dark Theme (New)
```css
--primary-main: #90caf9;
--primary-light: #e3f2fd;
--primary-dark: #42a5f5;
--secondary-main: #ce93d8;
--secondary-light: #f3e5f5;
--secondary-dark: #ab47bc;
--background-default: #121212;
--background-paper: #1e1e1e;
--text-primary: #ffffff;
--text-secondary: rgba(255, 255, 255, 0.7);
--text-disabled: rgba(255, 255, 255, 0.3);
--divider: rgba(255, 255, 255, 0.12);
--error-main: #f44336;
--warning-main: #ff9800;
--info-main: #2196f3;
--success-main: #4caf50;
```

### Rationale for Color Choices

1. **Primary Color (#90caf9)**: Light blue that works well on dark backgrounds, maintaining the application's brand identity
2. **Background (#121212)**: Near-black that reduces eye strain while maintaining readability
3. **Paper (#1e1e1e)**: Slightly lighter surface color for cards and elevated surfaces
4. **Text (#ffffff)**: Pure white for maximum contrast against dark backgrounds
5. **Secondary Colors**: Adjusted to maintain visibility and aesthetic harmony

### Implementation Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         User Action                          │
│                  (Toggle Switch Click)                       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    ThemeContextProvider                      │
│  ┌─────────────────┐  ┌──────────────────┐  ┌────────────┐ │
│  │  Theme State    │  │  Preference Mgmt  │  │   MUI      │ │
│  │  (light/dark)   │  │  (localStorage)   │  │  Theme     │ │
│  └─────────────────┘  └──────────────────┘  └────────────┘ │
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│  ThemeProvider  │ │  CSS Variables  │ │   Components    │
│  (MUI Context)  │ │  (globals.css)  │ │   (All UI)      │
└─────────────────┘ └─────────────────┘ └─────────────────┘
```

### Component Changes

#### New Components
1. **ThemeToggle.tsx** - Toggle switch with icon and label
2. **ThemeProvider.tsx** - Wrapper component managing theme state

#### Modified Components
1. **AppShell.tsx** - Integrate ThemeProvider and ThemeToggle
2. **globals.css** - Update CSS variables to use theme-aware values

### State Management

```typescript
// Theme Context Type
interface ThemeContextType {
  mode: 'light' | 'dark' | 'system';
  currentMode: 'light' | 'dark'; // Computed based on mode + system preference
  toggleTheme: () => void;
  setTheme: (mode: 'light' | 'dark' | 'system') => void;
}

// Storage Schema
interface ThemeStorage {
  preference: 'light' | 'dark' | 'system';
  version: number; // For future migrations
}
```

---

## Technical Implementation

### Step 1: Create Theme Context

**File**: `src/context/ThemeContext.tsx`

```typescript
import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';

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
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const getInitialPreference = (): ThemePreference => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && ['light', 'dark', 'system'].includes(stored)) {
    return stored as ThemePreference;
  }
  return 'system';
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preference, setPreference] = useState<ThemePreference>(getInitialPreference);
  const [systemMode, setSystemMode] = useState<ThemeMode>(getSystemPreference);

  // Listen for system preference changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemMode(e.matches ? 'dark' : 'light');
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Persist preference to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, preference);
  }, [preference]);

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

  const value = {
    preference,
    currentMode,
    toggleTheme,
    setPreference,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
```

### Step 2: Update MUI Theme Configuration

**File**: `src/theme/index.ts` (new file)

```typescript
import { createTheme, ThemeOptions } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    tertiary?: Palette['primary'];
  }
  interface PaletteOptions {
    tertiary?: PaletteOptions['primary'];
  }
}

const lightPalette: ThemeOptions['palette'] = {
  mode: 'light',
  primary: {
    main: '#1976d2',
    light: '#42a5f5',
    dark: '#1565c0',
    contrastText: '#ffffff',
  },
  secondary: {
    main: '#9c27b0',
    light: '#ba68c8',
    dark: '#7b1fa2',
    contrastText: '#ffffff',
  },
  tertiary: {
    main: '#4caf50',
    light: '#81c784',
    dark: '#388e3c',
    contrastText: '#ffffff',
  },
  background: {
    default: '#f5f5f5',
    paper: '#ffffff',
  },
  text: {
    primary: 'rgba(0, 0, 0, 0.87)',
    secondary: 'rgba(0, 0, 0, 0.6)',
    disabled: 'rgba(0, 0, 0, 0.38)',
  },
  divider: 'rgba(0, 0, 0, 0.12)',
  error: {
    main: '#d32f2f',
    light: '#ef5350',
    dark: '#c62828',
  },
  warning: {
    main: '#ed6c02',
    light: '#ff9800',
    dark: '#e65100',
  },
  info: {
    main: '#0288d1',
    light: '#03a9f4',
    dark: '#01579b',
  },
  success: {
    main: '#2e7d32',
    light: '#4caf50',
    dark: '#1b5e20',
  },
};

const darkPalette: ThemeOptions['palette'] = {
  mode: 'dark',
  primary: {
    main: '#90caf9',
    light: '#e3f2fd',
    dark: '#42a5f5',
    contrastText: '#000000',
  },
  secondary: {
    main: '#ce93d8',
    light: '#f3e5f5',
    dark: '#ab47bc',
    contrastText: '#000000',
  },
  tertiary: {
    main: '#81c784',
    light: '#c8e6c9',
    dark: '#4caf50',
    contrastText: '#000000',
  },
  background: {
    default: '#121212',
    paper: '#1e1e1e',
  },
  text: {
    primary: '#ffffff',
    secondary: 'rgba(255, 255, 255, 0.7)',
    disabled: 'rgba(255, 255, 255, 0.3)',
  },
  divider: 'rgba(255, 255, 255, 0.12)',
  error: {
    main: '#f44336',
    light: '#e57373',
    dark: '#d32f2f',
  },
  warning: {
    main: '#ff9800',
    light: '#ffb74d',
    dark: '#f57c00',
  },
  info: {
    main: '#2196f3',
    light: '#64b5f6',
    dark: '#1976d2',
  },
  success: {
    main: '#4caf50',
    light: '#81c784',
    dark: '#388e3c',
  },
};

export const getTheme = (mode: 'light' | 'dark') => {
  const palette = mode === 'dark' ? darkPalette : lightPalette;
  
  return createTheme({
    palette,
    typography: {
      fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      h1: {
        fontWeight: 500,
      },
      h2: {
        fontWeight: 500,
      },
      h3: {
        fontWeight: 500,
      },
    },
    components: {
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundColor: palette.primary.main,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            backgroundColor: palette.background.paper,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          containedPrimary: {
            color: palette.primary.contrastText,
          },
          containedSecondary: {
            color: palette.secondary.contrastText,
          },
        },
      },
    },
  });
};
```

### Step 3: Create Theme Toggle Component

**File**: `src/components/ThemeToggle.tsx` (new file)

```typescript
import React from 'react';
import { IconButton, Tooltip, useTheme as useMuiTheme } from '@mui/material';
import { DarkMode, LightMode, SettingsBrightness } from '@mui/icons-material';
import { useTheme } from '../context/ThemeContext';

type ThemeToggleMode = 'icon-only' | 'full';

interface ThemeToggleProps {
  mode?: ThemeToggleMode;
  size?: 'small' | 'medium' | 'large';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  mode = 'icon-only',
  size = 'medium',
}) => {
  const { currentMode, toggleTheme, preference } = useTheme();
  const muiTheme = useMuiTheme();

  const getIcon = () => {
    if (mode === 'icon-only') {
      return currentMode === 'dark' ? <LightMode /> : <DarkMode />;
    }
    // Full mode with system indicator
    if (preference === 'system') {
      return <SettingsBrightness />;
    }
    return currentMode === 'dark' ? <LightMode /> : <DarkMode />;
  };

  const getTooltip = () => {
    if (preference === 'system') {
      return `Theme: System (current: ${currentMode}) - Click to toggle`;
    }
    return `Theme: ${currentMode === 'dark' ? 'Dark' : 'Light'} - Click to toggle`;
  };

  const icon = getIcon();
  const tooltip = getTooltip();

  return (
    <Tooltip title={tooltip} arrow>
      <IconButton
        onClick={toggleTheme}
        size={size}
        aria-label={`Toggle theme, current mode is ${currentMode}`}
        sx={{
          color: muiTheme.palette.mode === 'dark' 
            ? muiTheme.palette.text.primary 
            : muiTheme.palette.text.primary,
        }}
      >
        {icon}
        {mode === 'full' && (
          <span style={{ marginLeft: '8px' }}>
            {preference === 'system' ? 'Auto' : currentMode.charAt(0).toUpperCase() + currentMode.slice(1)}
          </span>
        )}
      </IconButton>
    </Tooltip>
  );
};

// Advanced theme selector with menu (optional enhancement)
interface ThemeSelectorProps {
  size?: 'small' | 'medium' | 'large';
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ size = 'medium' }) => {
  const { preference, setPreference } = useTheme();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSelect = (newPreference: ThemePreference) => {
    setPreference(newPreference);
    handleClose();
  };

  return (
    <div>
      <Tooltip title={`Current theme: ${preference}`} arrow>
        <IconButton onClick={handleClick} size={size}>
          <SettingsBrightness />
        </IconButton>
      </Tooltip>
      {/* Menu implementation would go here */}
    </div>
  );
};
```

### Step 4: Update AppShell.tsx

**Changes to AppShell.tsx**:

1. Import ThemeProvider and ThemeToggle
2. Wrap the app with ThemeProvider
3. Add ThemeToggle to the header
4. Use theme-aware MUI theme

```typescript
// Add imports
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { getTheme } from '../theme';
import { ThemeProvider as AppThemeProvider, useTheme } from '../context/ThemeContext';
import { ThemeToggle } from '../components/ThemeToggle';

// Wrap the entire AppShell component with both providers
function AppShell({ children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  // ... existing state

  // Replace the ThemeProvider in the return statement
  return (
    <AppThemeProvider>
      <ThemeWrapper>
        {({ currentMode }) => (
          <MuiThemeProvider theme={getTheme(currentMode)}>
            <ErrorNotificationProvider>
              <RecipeCountContext.Provider value={{ count: numRecipes, refresh: fetchRecipeCount }}>
                <AppDrawer open={menuOpen} numRecipes={numRecipes} personalNumRecipes={personalNumRecipes} onClose={handleDrawerClose} />
                <AppHeader open={menuOpen} onDrawerOpen={handleDrawerOpen} />
                <Container maxWidth="xl">
                  <Main open={menuOpen}>
                    <ApiErrorBoundary>
                      {children}
                    </ApiErrorBoundary>
                  </Main>
                  <Footer />
                </Container>
              </RecipeCountContext.Provider>
            </ErrorNotificationProvider>
          </MuiThemeProvider>
        )}
      </ThemeWrapper>
    </AppThemeProvider>
  );
}

// Helper component to access theme context
function ThemeWrapper({ children }: { children: (props: { currentMode: 'light' | 'dark' }) => React.ReactNode }) {
  const { currentMode } = useTheme();
  return children({ currentMode });
}

// In AppHeader component, add ThemeToggle to the toolbar
// Next to the AuthButton
<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
  <ThemeToggle />
  <AuthButton />
  <Tooltip title={signedIn ? 'Account — signed in' : 'Account — signed out'}>
    {/* ... existing account icon button */}
  </Tooltip>
</Box>
```

### Step 5: Update CSS Variables

**File**: `src/styles/globals.css` (update)

```css
:root {
  /* Light theme colors (default) */
  --color-primary: #1976d2;
  --color-primary-light: #42a5f5;
  --color-secondary: #9c27b0;
  --color-background: #f5f5f5;
  --color-background-paper: #ffffff;
  --color-surface: #ffffff;
  --color-text-primary: rgba(0, 0, 0, 0.87);
  --color-text-secondary: rgba(0, 0, 0, 0.6);
  --color-text-disabled: rgba(0, 0, 0, 0.38);
  --color-border: rgba(0, 0, 0, 0.12);
  --color-error: #d32f2f;
  --color-warning: #ed6c02;
  --color-success: #2e7d32;
  
  /* Gradient definitions */
  --primary-glow: conic-gradient(
    from 180deg at 50% 50%,
    #16abff33 0deg,
    #0885ff33 55deg,
    #54d6ff33 120deg,
    #0071ff33 160deg,
    transparent 360deg
  );
  --secondary-glow: radial-gradient(
    rgba(255, 255, 255, 1),
    rgba(255, 255, 255, 0)
  );
  
  --tile-start-rgb: 239, 245, 249;
  --tile-end-rgb: 228, 232, 233;
  --tile-border: conic-gradient(
    #00000080,
    #00000040,
    #00000030,
    #00000020,
    #00000010,
    #00000010,
    #00000080
  );
  
  --callout-rgb: 238, 240, 241;
  --callout-border-rgb: 172, 175, 176;
  --card-rgb: 180, 185, 188;
  --card-border-rgb: 131, 134, 135;
}

/* Dark theme colors */
[data-theme="dark"] {
  --color-primary: #90caf9;
  --color-primary-light: #e3f2fd;
  --color-secondary: #ce93d8;
  --color-background: #121212;
  --color-background-paper: #1e1e1e;
  --color-surface: #1e1e1e;
  --color-text-primary: #ffffff;
  --color-text-secondary: rgba(255, 255, 255, 0.7);
  --color-text-disabled: rgba(255, 255, 255, 0.3);
  --color-border: rgba(255, 255, 255, 0.12);
  --color-error: #f44336;
  --color-warning: #ff9800;
  --color-success: #4caf50;
  
  --primary-glow: radial-gradient(rgba(1, 65, 255, 0.4), rgba(1, 65, 255, 0));
  --secondary-glow: linear-gradient(
    to bottom right,
    rgba(1, 65, 255, 0),
    rgba(1, 65, 255, 0),
    rgba(1, 65, 255, 0.3)
  );
  
  --tile-start-rgb: 2, 13, 46;
  --tile-end-rgb: 2, 5, 19;
  --tile-border: conic-gradient(
    #ffffff80,
    #ffffff40,
    #ffffff30,
    #ffffff20,
    #ffffff10,
    #ffffff10,
    #ffffff80
  );
  
  --callout-rgb: 20, 20, 20;
  --callout-border-rgb: 108, 108, 108;
  --card-rgb: 100, 100, 100;
  --card-border-rgb: 200, 200, 200;
}

/* System preference dark mode (fallback for older implementation) */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
    --color-primary: #90caf9;
    --color-primary-light: #e3f2fd;
    --color-secondary: #ce93d8;
    --color-background: #121212;
    --color-background-paper: #1e1e1e;
    --color-surface: #1e1e1e;
    --color-text-primary: #ffffff;
    --color-text-secondary: rgba(255, 255, 255, 0.7);
    --color-text-disabled: rgba(255, 255, 255, 0.3);
    --color-border: rgba(255, 255, 255, 0.12);
    --color-error: #f44336;
    --color-warning: #ff9800;
    --color-success: #4caf50;
  }
}

/* Base styles */
* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

html,
body {
  max-width: 100vw;
  overflow-x: hidden;
}

body {
  color: var(--color-text-primary);
  background: var(--color-background);
}

/* Ensure smooth transitions when theme changes */
* {
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

/* Prevent transition on page load */
.no-transition * {
  transition: none !important;
}

a {
  color: inherit;
  text-decoration: none;
}

@media (prefers-color-scheme: dark) {
  html {
    color-scheme: dark;
  }
}
```

### Step 6: Update Index Page

**File**: `src/pages/index.tsx` (update)

```typescript
import { Fragment, Suspense, lazy, useEffect, useState } from 'react';
import { TextContextProvider } from '@context/TextContextProvider';
import { CssBaseline } from '@mui/material';

const DynamicApp = lazy(() => import('@components/App'));

export default function Home(): React.JSX.Element {
  // Prevent flash of wrong theme
  const [noTransition, setNoTransition] = useState(true);
  
  useEffect(() => {
    // Remove no-transition class after initial paint
    const timer = setTimeout(() => setNoTransition(false), 100);
    return () => clearTimeout(timer);
  }, []);
  
  return (
    <Fragment>
      <TextContextProvider>
        <HomeLayout noTransition={noTransition} />
      </TextContextProvider>
    </Fragment>
  )
}

function HomeLayout({ noTransition }: { noTransition: boolean }): React.JSX.Element {
  return (
    <Fragment>
      <CssBaseline />
      <Suspense fallback={<div style={{ textAlign: 'center' }}>Loading...</div>}>
        <div className={noTransition ? 'no-transition' : ''}>
          <DynamicApp />
        </div>
      </Suspense>
    </Fragment>
  )
}
```

---

## Component-Specific Adaptations

### Recipe Cards

**Current**: Light background cards on light surface
**Required**: Dark background cards on dark surface with proper elevation

```css
/* In component-specific CSS or styled components */
.MuiCard-root {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
}
```

### Typography

**Current**: Black/gray text
**Required**: White/gray text in dark mode

- MUI Typography components will automatically use theme palette
- Custom typography should use CSS variables or theme colors

### Icons

**Current**: Some icons have hardcoded colors (#505050)
**Required**: Use theme-aware colors

```typescript
// Before
<FormatListBulletedIcon style={{ color: '#505050' }} />

// After
<FormatListBulletedIcon sx={{ color: 'text.secondary' }} />
```

### Search Input

**Current**: Hardcoded background colors
**Required**: Use theme colors

```typescript
// Before
sx={{ mx: 2, backgroundColor: 'rgba(255,255,255,0.15)', ... }}

// After
sx={{ 
  mx: 2, 
  backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.05)',
  ... 
}}
```

### App Bar

**Current**: Hardcoded background color (#2196f3)
**Required**: Use primary color from theme

```typescript
// Remove hardcoded style
<StyledAppBar open={props.open} position="fixed">
// The theme will handle the background color through palette.primary.main
```

---

## Testing Plan

### Unit Tests

1. **ThemeContext Tests**
   - [ ] Verify initial preference loading from localStorage
   - [ ] Verify toggle between light/dark
   - [ ] Verify system preference detection
   - [ ] Verify preference persistence

2. **Theme Toggle Tests**
   - [ ] Verify click handler calls toggleTheme
   - [ ] Verify icon changes based on current mode
   - [ ] Verify accessibility attributes

3. **Theme Provider Tests**
   - [ ] Verify correct theme is returned based on mode
   - [ ] Verify all palette colors are present

### Integration Tests

1. **Full Application Flow**
   - [ ] Verify theme toggle appears in header
   - [ ] Verify clicking toggle changes theme
   - [ ] Verify theme persists after page refresh
   - [ ] Verify system preference changes trigger theme update

2. **Component Rendering**
   - [ ] Verify all pages render correctly in both themes
   - [ ] Verify MUI components adapt to theme
   - [ ] Verify custom CSS variables work in both themes

### Manual Testing

1. **Cross-Browser Testing**
   - [ ] Chrome
   - [ ] Firefox
   - [ ] Safari
   - [ ] Edge

2. **Device Testing**
   - [ ] Desktop
   - [ ] Tablet
   - [ ] Mobile

3. **Accessibility Testing**
   - [ ] Screen reader navigation
   - [ ] Keyboard navigation
   - [ ] High contrast mode
   - [ ] Reduced motion preference

### Visual Regression Testing

1. **Screenshot Comparison**
   - [ ] Capture screenshots of all pages in both themes
   - [ ] Verify no visual regressions
   - [ ] Verify consistent spacing, alignment, and colors

---

## Acceptance Criteria

- [ ] User can toggle between light and dark themes via UI control
- [ ] Theme preference persists across browser sessions
- [ ] System color scheme preference is respected when set to "system"
- [ ] All UI elements are visible and readable in both themes
- [ ] No layout shifts or flickering when switching themes
- [ ] All colors meet WCAG 2.1 AA contrast requirements
- [ ] Theme toggle is accessible via keyboard and screen reader
- [ ] Performance: Theme switch completes within 100ms

---

## Migration Strategy

### Phase 1: Foundation (High Priority)
1. Create ThemeContext and ThemeProvider
2. Create theme configuration files
3. Update AppShell to use ThemeProvider
4. Add ThemeToggle component to header
5. Update CSS variables to support both themes

### Phase 2: Component Updates (Medium Priority)
1. Update AppBar and header components
2. Update navigation drawer
3. Update recipe card components
4. Update form components
5. Update page layouts

### Phase 3: Polish (Low Priority)
1. Add smooth transitions between themes
2. Implement theme preference menu (light/dark/system)
3. Add theme indicator to settings page
4. Add theme import/export functionality

---

## Rollback Plan

If issues are discovered after deployment:

1. **Immediate**: Revert to previous version
2. **Short-term**: 
   - Re-enable only light theme
   - Keep toggle but force light mode
   - Remove toggle until issues are fixed
3. **Long-term**: Fix issues and redeploy

---

## Dependencies

- React 19 (already installed)
- Material-UI v9 (already installed)
- No new external dependencies required

---

## Files to Create

1. `src/context/ThemeContext.tsx` - Theme context provider
2. `src/theme/index.ts` - Theme configuration
3. `src/components/ThemeToggle.tsx` - Theme toggle component

## Files to Modify

1. `src/components/AppShell.tsx` - Integrate ThemeProvider and ThemeToggle
2. `src/styles/globals.css` - Update CSS variables
3. `src/pages/index.tsx` - Add no-transition class
4. All component files with hardcoded colors - Replace with theme-aware colors

---

## Estimates

- **Design & Planning**: 2 hours (this document)
- **Core Implementation**: 4 hours (ThemeContext, ThemeProvider, ThemeToggle, AppShell integration)
- **CSS Updates**: 2 hours (globals.css, component-specific styles)
- **Component Updates**: 4 hours (updating hardcoded colors across components)
- **Testing**: 4 hours (unit, integration, manual)
- **Total**: ~16 hours

---

## Success Metrics

1. **Adoption Rate**: % of users who enable dark mode within first week
2. **Error Rate**: % of sessions with theme-related errors
3. **Performance**: Theme switch time < 100ms
4. **User Satisfaction**: Feedback from user testing sessions

---

## References

- [Material-UI Theming Documentation](https://mui.com/material-ui/customization/theming/)
- [CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/)
- [WCAG 2.1 Guidelines](https://www.w3.org/TR/WCAG21/)
- [prefers-color-scheme MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)

---

## Appendix: Color Palette Preview

### Light Theme
| Element | Color | Hex | Usage |
|---------|-------|-----|-------|
| Primary | Blue | #1976d2 | Buttons, links, active states |
| Secondary | Purple | #9c27b0 | Secondary actions |
| Background | Light Gray | #f5f5f5 | Page background |
| Surface | White | #ffffff | Cards, dialogs |
| Text | Dark Gray | rgba(0,0,0,0.87) | Primary text |
| Divider | Light Gray | rgba(0,0,0,0.12) | Borders, dividers |

### Dark Theme
| Element | Color | Hex | Usage |
|---------|-------|-----|-------|
| Primary | Light Blue | #90caf9 | Buttons, links, active states |
| Secondary | Light Purple | #ce93d8 | Secondary actions |
| Background | Near Black | #121212 | Page background |
| Surface | Dark Gray | #1e1e1e | Cards, dialogs |
| Text | White | #ffffff | Primary text |
| Divider | Light Gray | rgba(255,255,255,0.12) | Borders, dividers |

---

*Document Version: 1.0.0*
*Last Updated: 2024-12-19*
*Author: Vibe CLI Agent*
