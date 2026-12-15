import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { lightTheme, darkTheme } from './theme';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { LiveMapPage } from './pages/LiveMap';
import { DriversPage } from './pages/Drivers';
import { TripsPage } from './pages/TripsPage';
import { CalendarPage } from './pages/Calendar';
import { Settings } from './pages/Settings';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Box, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { DarkModeProvider, useDarkMode } from './hooks/useDarkMode';
import { TripsProvider } from './hooks/useTrips';

const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }} />;
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

const Layout: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { company } = useAuth();

  const pages = [
    { path: '/', title: 'Dashboard', component: Dashboard },
    { path: '/live-map', title: 'Live Map', component: LiveMapPage },
    { path: '/drivers', title: 'Drivers', component: DriversPage },
    { path: '/trips', title: 'Trips', component: TripsPage },
    { path: '/calendar', title: 'Calendar', component: CalendarPage },
    { path: '/settings', title: 'Settings', component: Settings },
  ];

  const currentPage = pages.find(p => window.location.pathname === p.path) || pages[0];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header
        onMenuClick={() => setSidebarOpen(true)}
        title={currentPage.title}
      />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: isMobile ? 1 : 3,
          transition: 'margin-left 0.3s ease',
          marginLeft: isMobile ? 0 : 0,
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
};

const AppRoutes: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/live-map" element={<LiveMapPage />} />
            <Route path="/drivers" element={<DriversPage />} />
            <Route path="/trips" element={<TripsPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

const AppContent: React.FC = () => {
  const { darkMode } = useDarkMode();
  const theme = darkMode ? darkTheme : lightTheme;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <TripsProvider>
          <AppRoutes />
        </TripsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

const App: React.FC = () => {
  return (
    <DarkModeProvider>
      <AppContent />
    </DarkModeProvider>
  );
};

export default App;