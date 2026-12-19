import React from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography,
  Chip, Avatar, Grid, Divider, IconButton, Tooltip
} from '@mui/material';
import {
  DirectionsCar, LocationOn, Schedule, Close, Map as MapIcon, Visibility,
  Person, Phone, Flag, HourglassBottom, Notes as NotesIcon, Route as RouteIcon,
  AttachMoney, Timer, CalendarToday
} from '@mui/icons-material';
import { Trip, Driver } from '../types';
import { TRIP_STATUS_LABELS } from '../data/mockData';
import { useTripRemainingKm } from '../hooks/useTripRemainingKm';

export const TRIP_STATUS_COLORS: Record<string, string> = {
  scheduled: '#1565C0',
  in_progress: '#00695C',
  completed: '#2E7D32',
  cancelled: '#C62828',
};

/**
 * Format an ISO timestamp as dd/mm/yy hh:mm:ss (24h) in local time.
 * e.g. 2026-12-15T14:30:45.000Z -> "15/12/26 16:30:45" (EET).
 * Returns '—' for missing/invalid values so dialogs never show "Invalid Date".
 */
export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '—';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${p(d.getFullYear() % 100)} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function getTripPayout(trip: Trip): string {
  if (trip.payoutType === 'per_km') {
    return `$${(trip.distanceKm * (trip.payoutPerKm || 0)).toFixed(2)}`;
  }
  return `$${(trip.contractAmount || 0).toFixed(2)}`;
}

const initials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase();

interface TripDetailDialogProps {
  open: boolean;
  onClose: () => void;
  trip: Trip | null;
  driver?: Driver | null;
  /** Navigate to the live map focused on this trip. Omit to hide the button. */
  onShowOnMap?: (trip: Trip) => void;
  /** Open the driver detail dialog. Omit to hide the button. */
  onViewDriver?: (driver: Driver) => void;
}

export const TripDetailDialog: React.FC<TripDetailDialogProps> = ({
  open, onClose, trip, driver, onShowOnMap, onViewDriver
}) => {
  const remainingKm = useTripRemainingKm(trip, driver);
  if (!trip) return null;

  const color = TRIP_STATUS_COLORS[trip.status] || '#757575';
  const statusLabel = TRIP_STATUS_LABELS[trip.status] || trip.status;
  const startIso = trip.actualStartTime || trip.scheduledStartTime;
  const endIso = trip.actualEndTime || trip.scheduledEndTime;
  const durationMinutes =
    startIso && endIso
      ? Math.max(0, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000))
      : trip.estimatedDurationMinutes || 0;
  const durationLabel =
    durationMinutes >= 60
      ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`
      : `${durationMinutes} min`;

  const detailRow = (icon: React.ReactNode, label: string, value: React.ReactNode) => (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 0.75 }}>
      <Box sx={{ color: 'text.secondary', mt: 0.25 }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {label}
        </Typography>
        {typeof value === 'string' ? (
          <Typography variant="body2" sx={{ fontWeight: 500, wordBreak: 'break-word' }}>{value}</Typography>
        ) : (
          value
        )}
      </Box>
    </Box>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      aria-label="Trip details"
      slotProps={{
        paper: { sx: { borderRadius: 2, maxHeight: '90vh', overflow: 'auto', p: 0 } }
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', p: 2, pb: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" component="span" sx={{ fontWeight: 600, display: 'block' }}>
            Trip Details
          </Typography>
          <Typography variant="caption" color="text.secondary" component="span" sx={{ fontFamily: 'monospace' }}>
            {trip.id}
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" aria-label="Close trip details"><Close /></IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 2, pt: 0 }}>
        {/* Route banner */}
        <Box sx={{ p: 2, borderRadius: 2, background: `linear-gradient(135deg, ${color}14 0%, ${color}08 100%)`, border: `1px solid ${color}40`, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
            <Chip
              label={statusLabel}
              size="small"
              color="default"
              sx={{ backgroundColor: `${color}15`, color, borderColor: `${color}40`, fontWeight: 600 }}
            />
            <Typography variant="body2" sx={{ fontWeight: 600, textAlign: 'right' }}>
              {trip.distanceKm.toFixed(1)} km
              <Typography component="span" variant="caption" color="text.secondary"> total</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {remainingKm == null ? 'Checking km left' : `${remainingKm.toFixed(1)} km left`}
              </Typography>
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pt: 0.5 }}>
              <LocationOn sx={{ color: '#00695C', fontSize: 20 }} />
              <Box sx={{ width: 2, height: 22, bgcolor: 'divider', my: 0.25 }} />
              <Flag sx={{ color: '#C62828', fontSize: 20 }} />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ pb: 1.5 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  From (pickup)
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 600, wordBreak: 'break-word' }}>
                  {trip.startLocation.address || 'Unknown'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {trip.startLocation.latitude.toFixed(6)}, {trip.startLocation.longitude.toFixed(6)}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  To (delivery)
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 600, wordBreak: 'break-word' }}>
                  {trip.endLocation.address || 'Unknown'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {trip.endLocation.latitude.toFixed(6)}, {trip.endLocation.longitude.toFixed(6)}
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Driver */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 1 }}>
          {driver ? (
            <>
              <Avatar
                sx={{ width: 40, height: 40, fontWeight: 600 }}
                style={{ background: `hsl(${driver.id.charCodeAt(3) * 10 % 360}, 60%, 45%)` }}
              >
                {initials(driver.name)}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{driver.name}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Phone sx={{ fontSize: 12 }} /> {driver.phone}
                  {driver.vehicleId ? ` • ${driver.vehicleId}` : ''}
                </Typography>
              </Box>
              {onViewDriver && (
                <Tooltip title="View driver details">
                  <IconButton size="small" onClick={() => { onViewDriver(driver); onClose(); }} aria-label="View driver details">
                    <Visibility fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">Driver not assigned</Typography>
          )}
        </Box>

        <Divider sx={{ my: 1 }} />

        {/* Schedule */}
        <Grid container spacing={1}>
          <Grid size={{ xs: 12, sm: 6 }}>
            {detailRow(<Schedule fontSize="small" />, 'Start', formatDateTime(trip.scheduledStartTime))}
            {detailRow(<Timer fontSize="small" />, 'Estimated duration', `${trip.estimatedDurationMinutes} min`)}
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            {detailRow(<HourglassBottom fontSize="small" />, 'End', formatDateTime(trip.scheduledEndTime))}
            {detailRow(<RouteIcon fontSize="small" />, 'Total distance', `${trip.distanceKm.toFixed(1)} km`)}
            {detailRow(<RouteIcon fontSize="small" />, 'Distance left', remainingKm == null ? 'Checking…' : `${remainingKm.toFixed(1)} km`)}
          </Grid>
        </Grid>

        <Divider sx={{ my: 1 }} />

        {/* Payout */}
        <Grid container spacing={1}>
          <Grid size={{ xs: 12, sm: 6 }}>
            {detailRow(
              <AttachMoney fontSize="small" />,
              'Payout',
              trip.payoutType === 'per_km'
                ? `${getTripPayout(trip)} (${trip.distanceKm.toFixed(1)} km × $${(trip.payoutPerKm || 0).toFixed(2)}/km)`
                : `${getTripPayout(trip)} (contract)`
            )}
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            {detailRow(<CalendarToday fontSize="small" />, 'Actual / planned span', `${formatDateTime(startIso)} → ${formatDateTime(endIso)}`)}
          </Grid>
        </Grid>

        <Divider sx={{ my: 1 }} />

        {/* Timeline */}
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mt: 1, mb: 0.5 }}>Timeline</Typography>
        {detailRow(<Person fontSize="small" />, 'Created', formatDateTime(trip.createdAt))}
        {detailRow(<Schedule fontSize="small" />, 'Scheduled start', formatDateTime(trip.scheduledStartTime))}
        {trip.actualStartTime && detailRow(<DirectionsCar fontSize="small" />, 'Actual start', formatDateTime(trip.actualStartTime))}
        {detailRow(<Flag fontSize="small" />, 'Scheduled end', formatDateTime(trip.scheduledEndTime))}
        {trip.actualEndTime && detailRow(<Flag fontSize="small" />, 'Actual end', formatDateTime(trip.actualEndTime))}
        {detailRow(<Timer fontSize="small" />, 'Duration', durationLabel)}

        {trip.notes && (
          <>
            <Divider sx={{ my: 1 }} />
            {detailRow(<NotesIcon fontSize="small" />, 'Notes', trip.notes)}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, pt: 1 }}>
        <Button onClick={onClose}>Close</Button>
        {onShowOnMap && (
          <Button
            variant="contained"
            startIcon={<MapIcon />}
            onClick={() => { onShowOnMap(trip); onClose(); }}
          >
            Display on Map
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};
