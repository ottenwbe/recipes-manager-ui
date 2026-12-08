import React from 'react';
import { IconButton, Tooltip, useTheme as useMuiTheme } from '@mui/material';
import { DarkMode, LightMode } from '@mui/icons-material';
import { useAppTheme } from '../context/ThemeContext';

type ThemeToggleMode = 'icon-only' | 'full';

interface ThemeToggleProps {
  mode?: ThemeToggleMode;
  size?: 'small' | 'medium' | 'large';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  mode = 'icon-only',
  size = 'medium',
}) => {
  const { currentMode, toggleTheme } = useAppTheme();
  const muiTheme = useMuiTheme();

  const getIcon = () => {
    if (mode === 'icon-only') {
      return currentMode === 'dark' ? <LightMode /> : <DarkMode />;
    }
    // For full mode, still use simple toggle icons
    return currentMode === 'dark' ? <LightMode /> : <DarkMode />;
  };

  const getTooltip = () => {
    return `Toggle theme - current: ${currentMode === 'dark' ? 'Dark' : 'Light'} mode`;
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
          color: muiTheme.palette.text.primary,
        }}
      >
        {icon}
      </IconButton>
    </Tooltip>
  );
};

export default ThemeToggle;
