import { createTheme, Shadows } from '@mui/material/styles';
import type { ThemeOptions } from '@mui/material/styles';

const baseShadows: Shadows = [
  'none',
  '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
  '0 4px 6px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.06)',
  '0 10px 15px rgba(0,0,0,0.06), 0 4px 6px rgba(0,0,0,0.05)',
  '0 20px 25px rgba(0,0,0,0.05), 0 10px 10px rgba(0,0,0,0.04)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
  '0 25px 50px rgba(0,0,0,0.05)',
];

const baseComponents = {
  MuiCssBaseline: {
    styleOverrides: {
      '*': { boxSizing: 'border-box' },
      html: { WebkitFontSmoothing: 'antialiased', MozOsxFontSmoothing: 'grayscale' },
      body: { backgroundColor: '#F5F7FA', minHeight: '100vh' },
      '::-webkit-scrollbar': { width: 8, height: 8 },
      '::-webkit-scrollbar-track': { background: 'transparent' },
      '::-webkit-scrollbar-thumb': { backgroundColor: '#B0B0C8', borderRadius: 4 },
      '::-webkit-scrollbar-thumb:hover': { backgroundColor: '#9090A8' },
    },
  },
  MuiButton: {
    styleOverrides: {
      root: { borderRadius: 8, padding: '8px 16px', fontWeight: 600 },
      contained: { boxShadow: '0 2px 4px rgba(21,101,192,0.3)' },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: { borderRadius: 16, border: '1px solid #E8E8F0', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' },
    },
  },
  MuiPaper: {
    styleOverrides: {
      root: { borderRadius: 16, backgroundImage: 'none' },
      elevation1: { boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)' },
    },
  },
  MuiTableContainer: {
    styleOverrides: { root: { borderRadius: 12, border: '1px solid #E8E8F0' } },
  },
  MuiTableHead: {
    styleOverrides: { root: { backgroundColor: '#F8F9FC', '& .MuiTableCell-head': { fontWeight: 600, color: '#3A3A5E', borderBottom: '2px solid #E0E0E8' } } },
  },
  MuiTableCell: {
    styleOverrides: { root: { padding: '12px 16px', borderBottom: '1px solid #F0F0F8' }, head: { fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' } },
  },
  MuiChip: {
    styleOverrides: { root: { borderRadius: 6, fontWeight: 500, fontSize: '0.75rem' }, sizeSmall: { height: 24 } },
  },
  MuiTextField: {
    styleOverrides: { root: { '& .MuiOutlinedInput-root': { borderRadius: 8, '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#90A4AE' }, '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#1565C0', borderWidth: 2 } } } },
  },
  MuiAppBar: {
    styleOverrides: {
      root: {
        backgroundColor: '#FFFFFF',
        color: '#1A1A2E',
        borderBottom: '1px solid #E8E8F0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      },
    },
  },
  MuiDrawer: {
    styleOverrides: { paper: { borderRight: '1px solid #E8E8F0', backgroundColor: '#FFFFFF' } },
  },
  MuiListItemButton: {
    styleOverrides: { root: { borderRadius: 8, margin: '4px 8px', '&.Mui-selected': { backgroundColor: '#E3F2FD', color: '#1565C0', '&:hover': { backgroundColor: '#BBDEFB' } } } },
  },
  MuiAvatar: {
    styleOverrides: { root: { fontWeight: 600 } },
  },
  MuiDialog: {
    styleOverrides: { paper: { borderRadius: 16, padding: 8 } },
  },
  MuiTooltip: {
    styleOverrides: { tooltip: { borderRadius: 8, fontSize: '0.75rem', padding: '8px 12px' } },
  },
};

const baseTheme: ThemeOptions = {
  palette: {
    mode: 'light',
    primary: {
      main: '#1565C0',
      light: '#42A5F5',
      dark: '#0D47A1',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#00695C',
      light: '#26A69A',
      dark: '#004D40',
      contrastText: '#FFFFFF',
    },
    error: {
      main: '#C62828',
      light: '#EF5350',
      dark: '#B71C1C',
    },
    warning: {
      main: '#F57F17',
      light: '#FFB300',
      dark: '#F9A825',
    },
    info: {
      main: '#0288D1',
      light: '#03A9F4',
      dark: '#01579B',
    },
    success: {
      main: '#2E7D32',
      light: '#4CAF50',
      dark: '#1B5E20',
    },
    background: {
      default: '#F5F7FA',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#1A1A2E',
      secondary: '#5A5A7E',
      disabled: '#9E9EAA',
    },
    divider: '#E0E0E8',
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontSize: '2.5rem', fontWeight: 700, lineHeight: 1.2 },
    h2: { fontSize: '2rem', fontWeight: 600, lineHeight: 1.3 },
    h3: { fontSize: '1.75rem', fontWeight: 600, lineHeight: 1.3 },
    h4: { fontSize: '1.5rem', fontWeight: 600, lineHeight: 1.4 },
    h5: { fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.4 },
    h6: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.5 },
    subtitle1: { fontSize: '1rem', fontWeight: 500, lineHeight: 1.5 },
    subtitle2: { fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.5 },
    body1: { fontSize: '1rem', fontWeight: 400, lineHeight: 1.6 },
    body2: { fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.6 },
    button: { fontSize: '0.875rem', fontWeight: 600, textTransform: 'none', letterSpacing: '0.02em' },
    caption: { fontSize: '0.75rem', fontWeight: 400, lineHeight: 1.5 },
    overline: { fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em' },
  },
  shape: {
    borderRadius: 12,
  },
  shadows: baseShadows,
  components: baseComponents,
};

export const lightTheme = createTheme(baseTheme);

export const darkTheme = createTheme({
  ...baseTheme,
  palette: {
    ...baseTheme.palette,
    mode: 'dark',
    primary: { main: '#64B5F6', light: '#90CAF9', dark: '#42A5F5', contrastText: '#000000' },
    secondary: { main: '#4DB6AC', light: '#80CBC4', dark: '#26A69A', contrastText: '#000000' },
    background: { default: '#1A1A2E', paper: '#22223A' },
    text: { primary: '#EAEAEE', secondary: '#A0A0B8', disabled: '#6E6E8A' },
    divider: '#3A3A5E',
  },
  components: {
    ...baseComponents,
    MuiCssBaseline: {
      styleOverrides: {
        ...baseComponents.MuiCssBaseline?.styleOverrides,
        body: { backgroundColor: '#1A1A2E', minHeight: '100vh' },
      },
    },
    MuiCard: {
      styleOverrides: { root: { borderRadius: 16, border: '1px solid #3A3A5E', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' } },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundColor: '#22223A', backgroundImage: 'none' } },
    },
    MuiTableHead: {
      styleOverrides: { root: { backgroundColor: '#2A2A4A', '& .MuiTableCell-head': { color: '#C0C0D8', borderBottom: '2px solid #3A3A5E' } } },
    },
    MuiTableCell: {
      styleOverrides: { root: { borderBottom: '1px solid #3A3A5E' } },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#22223A',
          color: '#EAEAEE',
          borderBottom: '1px solid #3A3A5E',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: { paper: { borderRight: '1px solid #3A3A5E', backgroundColor: '#22223A' } },
    },
    MuiListItemButton: {
      styleOverrides: { root: { '&.Mui-selected': { backgroundColor: '#1A3A5C', color: '#64B5F6', '&:hover': { backgroundColor: '#2A4A6C' } } } },
    },
  },
});