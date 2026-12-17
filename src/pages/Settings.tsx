import React, { useState } from 'react';
import { Box, Card, CardContent, Typography, TextField, Button, Grid, Divider, Switch, Alert, Avatar } from '@mui/material';
import { Save, Person, Business, Security, Palette, Notifications, DarkMode, LightMode } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useTrips } from '../hooks/useTrips';

export const Settings: React.FC = () => {
  const { company, usingSupabase } = useAuth();
  const { lastSyncedAt, drivers, trips } = useTrips();
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? JSON.parse(saved) : false;
  });
  const [notifications, setNotifications] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>Settings</Typography>
          <Typography variant="body1" color="text.secondary">Manage your dispatcher preferences</Typography>
        </Box>
        <Button variant="contained" onClick={handleSave} startIcon={<Save />}>Save Changes</Button>
      </Box>

      {saved && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSaved(false)}>Settings saved successfully!</Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Avatar sx={{ width: 56, height: 56, fontSize: '1.5rem', fontWeight: 700 }}>
              {company?.name.charAt(0)}
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>{company?.name}</Typography>
              <Typography variant="body2" color="text.secondary">Dispatcher Account</Typography>
            </Box>
          </Box>
          <Divider sx={{ my: 3 }} />
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField label="Company Name" defaultValue={company?.name} fullWidth size="small" disabled />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField label="Security Code" defaultValue={company?.securityCode} fullWidth size="small" disabled />
            </Grid>
            <Grid size={12}>
              <TextField label="Email" defaultValue="dispatch@apexlogistics.com" fullWidth size="small" />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
            <Palette sx={{ mr: 1, verticalAlign: 'middle' }} /> Appearance
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1 }}>
            <Box>
              <Typography variant="body1">Dark Mode</Typography>
              <Typography variant="caption" color="text.secondary">Switch between light and dark theme</Typography>
            </Box>
            <Switch
              checked={darkMode}
              onChange={(e) => setDarkMode(e.target.checked)}
              color="primary"
            />
          </Box>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
            <Notifications sx={{ mr: 1, verticalAlign: 'middle' }} /> Notifications
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1 }}>
              <Box>
                <Typography variant="body1">Push Notifications</Typography>
                <Typography variant="caption" color="text.secondary">Receive alerts for trip updates</Typography>
              </Box>
              <Switch checked={notifications} onChange={(e) => setNotifications(e.target.checked)} color="primary" />
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1 }}>
              <Box>
                <Typography variant="body1">Auto Refresh</Typography>
                <Typography variant="caption" color="text.secondary">Automatically update driver positions</Typography>
              </Box>
              <Switch checked={autoRefresh} onChange={(e) => setAutoRefresh(e.target.checked)} color="primary" />
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1 }}>
              <Box>
                <Typography variant="body1">Refresh Interval</Typography>
                <Typography variant="caption" color="text.secondary">How often to fetch new positions (seconds)</Typography>
              </Box>
              <TextField
                type="number"
                value={refreshInterval}
                onChange={(e) => setRefreshInterval(parseInt(e.target.value) || 30)}
                size="small"
                sx={{ width: 100 }}
              />
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
            <Security sx={{ mr: 1, verticalAlign: 'middle' }} /> Security
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Your security code is used to authenticate drivers and other dispatchers. Keep it confidential.
            Only share it with authorized personnel.
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <TextField
              label="Current Security Code"
              defaultValue={company?.securityCode}
              size="small"
              sx={{ minWidth: 200 }}
              disabled
            />
            <Button variant="outlined" startIcon={<Security />}>Regenerate Code</Button>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
            <Person sx={{ mr: 1, verticalAlign: 'middle' }} /> About
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            TruckTrack Dispatcher Dashboard v1.0.0
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Built with React, TypeScript, Material Design 3, and Leaflet Maps.
            {usingSupabase
              ? ` Data source: Supabase shared with the Android driver app (${drivers.length} drivers, ${trips.length} trips${lastSyncedAt ? `, last sync ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}). Prototype RLS is open — local/dev only.`
              : ' Data source: browser localStorage mock (set VITE_SUPABASE_* to use the database).'}
          </Typography>
          <Typography variant="caption" color="text.disabled">
            © 2024 TruckTrack. Free for commercial use.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};