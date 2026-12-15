import React from 'react';
import { Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Box, Typography, Divider, Avatar, IconButton, useTheme } from '@mui/material';
import {
  Dashboard, DirectionsCar, People, Schedule, Map, Settings, Logout, Business, LocalShipping
} from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: <Dashboard />, path: '/' },
  { id: 'live-map', label: 'Live Map', icon: <Map />, path: '/live-map' },
  { id: 'drivers', label: 'Drivers', icon: <People />, path: '/drivers' },
  { id: 'trips', label: 'Trips', icon: <LocalShipping />, path: '/trips' },
  { id: 'calendar', label: 'Calendar', icon: <Schedule />, path: '/calendar' },
  { id: 'settings', label: 'Settings', icon: <Settings />, path: '/settings' },
];

export const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const theme = useTheme();
  const { company, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleMenuClick = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <Drawer
      variant="temporary"
      open={open}
      onClose={onClose}
      ModalProps={{ keepMounted: true }}
      sx={{
        '& .MuiDrawer-paper': {
          width: 280,
          borderRight: `1px solid ${theme.palette.divider}`,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        },
      }}
    >
      <Box sx={{ p: 3, borderBottom: `1px solid ${theme.palette.divider}` }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <Avatar
            sx={{
              width: 48, height: 48, fontSize: '1.25rem', fontWeight: 700,
              background: 'linear-gradient(135deg, #1565C0 0%, #00695C 100%)',
            }}
          >
            {company?.name.charAt(0)}
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
              {company?.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">Dispatcher Portal</Typography>
          </Box>
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          {company?.securityCode}
        </Typography>
      </Box>

      <List sx={{ px: 1, py: 1 }} component="nav" aria-label="Main navigation">
        {menuItems.map((item) => (
          <ListItem key={item.id} disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton
              onClick={() => handleMenuClick(item.path)}
              selected={location.pathname === item.path}
              sx={{
                borderRadius: 2,
                px: 2,
                py: 1.5,
                '&.Mui-selected': {
                  backgroundColor: `${theme.palette.primary.light}20`,
                  color: theme.palette.primary.main,
                  '&:hover': { backgroundColor: `${theme.palette.primary.light}30` },
                  '& .MuiListItemIcon-root': { color: theme.palette.primary.main },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40, color: 'text.secondary' }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} sx={{ fontWeight: 500 }} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      <Divider sx={{ my: 1 }} />

      <List sx={{ px: 1, py: 1 }}>
        <ListItem disablePadding>
          <ListItemButton
            onClick={() => { logout(); navigate('/login'); onClose(); }}
            sx={{ borderRadius: 2, px: 2, py: 1.5, color: theme.palette.error.main }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}><Logout /></ListItemIcon>
            <ListItemText primary="Sign Out" sx={{ fontWeight: 500 }} />
          </ListItemButton>
        </ListItem>
      </List>

      <Box sx={{ position: 'absolute', bottom: 0, left: 0, right: 0, p: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
        <Typography variant="caption" color="text.disabled" align="center">
          v1.0.0 &copy; 2024 TruckTrack
        </Typography>
      </Box>
    </Drawer>
  );
};