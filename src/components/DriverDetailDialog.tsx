import React from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography,
  Chip, Avatar, Grid, Divider, List, ListItem, ListItemIcon, ListItemText,
  IconButton, Tooltip, Paper
} from '@mui/material';
import {
  Phone, Email, CreditCard, CalendarToday, DirectionsCar,
  LocationOn, Schedule, Close, Map, Directions, Visibility
} from '@mui/icons-material';
import { Driver, Trip } from '../types';
import { STATUS_LABELS, STATUS_COLORS } from '../data/mockData';
import { formatDateTime } from './TripDetailDialog';
import { useTripRemainingKm } from '../hooks/useTripRemainingKm';

interface DriverDetailDialogProps {
  open: boolean;
  onClose: () => void;
  driver: Driver | null;
  trips: Trip[];
  onAssignTrip: (driver: Driver) => void;
  onViewTrip: (trip: Trip) => void;
  onShowTripOnMap?: (trip: Trip) => void;
}

const statusColors: Record<string, string> = {
  scheduled: '#1565C0',
  in_progress: '#00695C',
  completed: '#2E7D32',
  cancelled: '#C62828',
};

function ActiveTripDistance({ trip, driver }: { trip: Trip; driver: Driver }) {
  const remainingKm = useTripRemainingKm(trip, driver);
  return (
    <Grid size={{ xs: 12, sm: 6 }}>
      <Typography variant="caption" color="text.secondary" gutterBottom>Distance</Typography>
      <Typography variant="body2" sx={{ fontWeight: 500 }}>{trip.distanceKm.toFixed(1)} km</Typography>
      <Typography variant="caption" color="text.secondary">
        {remainingKm == null ? 'Checking km left' : `${remainingKm.toFixed(1)} km left`}
      </Typography>
    </Grid>
  );
}

export const DriverDetailDialog: React.FC<DriverDetailDialogProps> = ({
  open, onClose, driver, trips, onAssignTrip, onViewTrip, onShowTripOnMap
}) => {
  if (!driver) return null;

  const driverTrips = trips.filter(t => t.driverId === driver.id);
  const activeTrip = trips.find(t => t.id === driver.currentTripId);
  const completedTrips = driverTrips.filter(t => t.status === 'completed').length;
  const totalDistance = driverTrips.reduce((sum, t) => sum + t.distanceKm, 0);
  const totalEarnings = driverTrips.reduce((sum, t) =>
    sum + (t.payoutType === 'per_km' ? t.distanceKm * (t.payoutPerKm || 0) : t.contractAmount || 0), 0);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: { sx: { borderRadius: 2, maxHeight: '90vh', overflow: 'auto', p: 0 } }
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 2, pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar
            sx={{ width: 56, height: 56, fontSize: '1.5rem', fontWeight: 700 }}
            style={{ background: `hsl(${driver.id.charCodeAt(3) * 10 % 360}, 60%, 45%)` }}
          >
            {driver.name.split(' ').map(n => n[0]).join('')}
          </Avatar>
          <Box>
            <Typography variant="h6" component="span" sx={{ fontWeight: 600, color: 'text.primary', display: 'block' }}>{driver.name}</Typography>
            <Chip
              label={STATUS_LABELS[driver.status]}
              size="small"
              color="default"
              sx={{
                mt: 0.5, backgroundColor: `${STATUS_COLORS[driver.status]}15`,
                color: STATUS_COLORS[driver.status], borderColor: `${STATUS_COLORS[driver.status]}40`,
              }}
            />
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" aria-label="Close driver details"><Close /></IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2, pt: 0 }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Box sx={{ p: 2, borderRadius: 2, backgroundColor: 'action.hover', height: '100%' }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Contact Info</Typography>
              <List dense sx={{ px: 0 }}>
                <ListItem disablePadding>
                  <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}><Phone /></ListItemIcon>
                  <ListItemText primary="Phone" secondary={driver.phone} />
                </ListItem>
                {driver.email && (
                  <ListItem disablePadding>
                    <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}><Email /></ListItemIcon>
                    <ListItemText primary="Email" secondary={driver.email} />
                  </ListItem>
                )}
              </List>
            </Box>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Box sx={{ p: 2, borderRadius: 2, backgroundColor: 'action.hover', height: '100%' }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>License & Vehicle</Typography>
              <List dense sx={{ px: 0 }}>
                <ListItem disablePadding>
                  <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}><CreditCard /></ListItemIcon>
                  <ListItemText primary="CDL Number" secondary={driver.licenseNumber} />
                </ListItem>
                <ListItem disablePadding>
                  <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}><CalendarToday /></ListItemIcon>
                  <ListItemText primary="License Expires" secondary={new Date(driver.licenseExpiry).toLocaleDateString()} />
                </ListItem>
                {driver.vehicleId && (
                  <ListItem disablePadding>
                    <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}><DirectionsCar /></ListItemIcon>
                    <ListItemText primary="Vehicle" secondary={driver.vehicleId} />
                  </ListItem>
                )}
              </List>
            </Box>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Box sx={{ p: 2, borderRadius: 2, backgroundColor: 'action.hover', height: '100%' }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Current Location</Typography>
              {driver.currentLocation ? (
                <List dense sx={{ px: 0 }}>
                  <ListItem disablePadding>
                    <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}><LocationOn /></ListItemIcon>
                    <ListItemText
                      primary={driver.currentLocation.address || 'Unknown'}
                      secondary={`Updated ${new Date(driver.currentLocation.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                    />
                  </ListItem>
                  <ListItem disablePadding>
                    <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}><Schedule /></ListItemIcon>
                    <ListItemText primary="Coordinates" secondary={`${driver.currentLocation.latitude.toFixed(6)}, ${driver.currentLocation.longitude.toFixed(6)}`} />
                  </ListItem>
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">No location data available</Typography>
              )}
            </Box>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Box sx={{ p: 2, borderRadius: 2, backgroundColor: 'action.hover', height: '100%' }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>Performance</Typography>
              <Grid container spacing={1}>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Completed Trips</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>{completedTrips}</Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Total Distance</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>{totalDistance.toFixed(1)} km</Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Total Earnings</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    ${totalEarnings.toFixed(2)}
                  </Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Avg per Trip</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {completedTrips > 0 ? `$${(totalEarnings / completedTrips).toFixed(2)}` : '$0.00'}
                  </Typography>
                </Grid>
              </Grid>
            </Box>
          </Grid>
        </Grid>

        {activeTrip && (
          <Box sx={{ mt: 3, p: 2, borderRadius: 2, background: 'linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 100%)', border: '1px solid #90CAF9' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#1565C0' }}>Active Trip</Typography>
              <Chip label="IN PROGRESS" size="small" color="primary" />
            </Box>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="caption" color="text.secondary" gutterBottom>Pickup</Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>{activeTrip.startLocation.address}</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="caption" color="text.secondary" gutterBottom>Delivery</Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>{activeTrip.endLocation.address}</Typography>
              </Grid>
              <ActiveTripDistance trip={activeTrip} driver={driver} />
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="caption" color="text.secondary" gutterBottom>Started</Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {activeTrip.actualStartTime ? formatDateTime(activeTrip.actualStartTime) : 'Not started'}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="caption" color="text.secondary" gutterBottom>ETA</Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>{formatDateTime(activeTrip.scheduledEndTime)}</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography variant="caption" color="text.secondary" gutterBottom>Payout</Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  {activeTrip.payoutType === 'per_km'
                    ? `$${(activeTrip.distanceKm * (activeTrip.payoutPerKm || 0)).toFixed(2)}`
                    : `$${activeTrip.contractAmount?.toFixed(2)}`}
                </Typography>
              </Grid>
            </Grid>
            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
              {onShowTripOnMap && (
                <Button variant="outlined" size="small" startIcon={<Map />} onClick={() => { onShowTripOnMap(activeTrip); onClose(); }}>
                  Display on Map
                </Button>
              )}
              <Button variant="outlined" size="small" startIcon={<Visibility />} onClick={() => { onViewTrip(activeTrip); onClose(); }}>
                Trip Details
              </Button>
            </Box>
          </Box>
        )}

        <Divider sx={{ my: 3 }} />

        <Typography variant="h6" gutterBottom>Recent Trips</Typography>
        {driverTrips.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 3, display: 'block', textAlign: 'center' }}>
            No trips assigned yet
          </Typography>
        ) : (
          <List dense>
            {driverTrips.slice(0, 10).map((trip) => (
              <ListItem key={trip.id} disablePadding sx={{ py: 1, borderBottom: `1px solid ${'divider'}` }}>
                <ListItemIcon sx={{ minWidth: 40, color: STATUS_COLORS[trip.status] }}>
                  <Chip
                    label={STATUS_LABELS[trip.status]}
                    size="small"
                    variant="outlined"
                    sx={{
                      borderColor: `${STATUS_COLORS[trip.status]}40`, color: STATUS_COLORS[trip.status], height: 20
                    }}
                  />
                </ListItemIcon>
                <ListItemText
                  primary={trip.endLocation.address}
                  slotProps={{ secondary: { component: 'span' } }}
                  secondary={
                    <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 0.5 }}>
                      <Typography component="span" variant="caption" color="text.secondary">
                        {formatDateTime(trip.scheduledStartTime)} • {trip.distanceKm.toFixed(1)} km
                      </Typography>
                      <Typography component="span" variant="caption" sx={{ fontWeight: 500, color: 'primary' }}>
                        {trip.payoutType === 'per_km'
                          ? `$${(trip.distanceKm * (trip.payoutPerKm || 0)).toFixed(2)}`
                          : `$${trip.contractAmount?.toFixed(2)}`}
                        </Typography>
                    </Box>
                  }
                />
                <Tooltip title="View trip details">
                  <IconButton size="small" onClick={() => { onViewTrip(trip); onClose(); }}>
                    <Visibility fontSize="small" />
                  </IconButton>
                </Tooltip>
              </ListItem>
            ))}
          </List>
        )}

        <DialogActions sx={{ p: 2, pt: 0 }}>
          <Button onClick={onClose}>Close</Button>
          {driver.status === 'available' && (
            <Button variant="contained" onClick={() => { onAssignTrip(driver); onClose(); }} startIcon={<DirectionsCar />}>
              Assign Trip
            </Button>
          )}
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
};