import React from 'react';
import { AppBar, Toolbar, Typography, IconButton, Box, Avatar, Menu, MenuItem, useTheme } from '@mui/material';
import { Menu as MenuIcon, Notifications, DarkMode, LightMode, Person, Settings, Logout } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { useDarkMode } from '../hooks/useDarkMode';

interface HeaderProps {
  onMenuClick: () => void;
  title: string;
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick, title }) => {
  const theme = useTheme();
  const { company, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useDarkMode();
  const navigate = useNavigate();
  const [anchorElProfile, setAnchorElProfile] = React.useState<HTMLElement | null>(null);
  const [anchorElNotif, setAnchorElNotif] = React.useState<HTMLElement | null>(null);

  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElProfile(event.currentTarget);
  };

  const handleNotifMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElNotif(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorElProfile(null);
    setAnchorElNotif(null);
  };

  const handleLogout = () => {
    handleMenuClose();
    logout();
    navigate('/login');
  };

  return (
    <AppBar position="sticky" color="default" elevation={0} sx={{ zIndex: 1100 }}>
      <Toolbar>
        <IconButton
          edge="start"
          onClick={onMenuClick}
          sx={{ mr: 1.5, borderRadius: 2, color: 'text.primary' }}
          aria-label="Open navigation menu"
        >
          <MenuIcon />
        </IconButton>

        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary', whiteSpace: 'nowrap' }}>
            {title}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton onClick={toggleDarkMode} aria-label="Toggle dark mode" sx={{ borderRadius: 2 }}>
            {darkMode ? <LightMode /> : <DarkMode />}
          </IconButton>

          {/* Notification icon with menu */}
          <IconButton onClick={handleNotifMenuOpen} aria-label="Notifications">
            <Notifications />
          </IconButton>

          {/* Profile avatar with menu */}
          <IconButton onClick={handleProfileMenuOpen} aria-label="Account menu" sx={{ borderRadius: 2 }}>
            <Avatar
              sx={{
                width: 36, height: 36, fontSize: '0.875rem', fontWeight: 600,
                background: 'linear-gradient(135deg, #1565C0 0%, #00695C 100%)',
              }}
            >
              {company?.name.charAt(0)}
            </Avatar>
          </IconButton>
        </Box>

        {/* Profile dropdown menu */}
        <Menu
          anchorEl={anchorElProfile}
          open={Boolean(anchorElProfile)}
          onClose={handleMenuClose}
        >
          <MenuItem onClick={handleLogout}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="body2">{company?.name}</Typography>
            </Box>
          </MenuItem>
          <MenuItem onClick={() => navigate('/settings')}>Settings</MenuItem>
        </Menu>

        {/* Notification dropdown menu */}
        <Menu
          anchorEl={anchorElNotif}
          open={Boolean(anchorElNotif)}
          onClose={handleMenuClose}
        >
          <MenuItem onClick={() => navigate('/trips')}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="body1">New trip assignment</Typography>
              <Typography variant="caption" color="text.secondary">2 hours ago</Typography>
            </Box>
          </MenuItem>
          <MenuItem onClick={handleMenuClose}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="body1">Status update</Typography>
              <Typography variant="caption" color="text.secondary">Yesterday</Typography>
            </Box>
          </MenuItem>
          <MenuItem onClick={handleMenuClose}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="body1">System alert</Typography>
              <Typography variant="caption" color="text.secondary">2 days ago</Typography>
            </Box>
          </MenuItem>
          <MenuItem divider />
          <MenuItem onClick={handleMenuClose}>Mark all as read</MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
};