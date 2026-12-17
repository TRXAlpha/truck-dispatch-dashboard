import React, { useState, useEffect } from 'react';
import { Box, Card, CardContent, Typography, Button, Tooltip, Grid, Avatar, Snackbar, Alert } from '@mui/material';
import { Refresh, MyLocation, DirectionsCar } from '@mui/icons-material';
import { useTrips } from '../hooks/useTrips';
import { useAuth } from '../hooks/useAuth';
import { useSearchParams } from 'react-router-dom';
import { LiveMap as LiveMapComponent, MapViewCommand } from '../components/LiveMap';
import { DriverDetailDialog } from '../components/DriverDetailDialog';
import { TripForm } from '../components/TripForm';
import { TripDetailDialog } from '../components/TripDetailDialog';
import { Trip } from '../types';
import { STATUS_COLORS, STATUS_LABELS } from '../data/mockData';

export const LiveMapPage: React.FC = () => {
  const { drivers, trips, addTrip, refreshDriverLocations } = useTrips();
  const { company } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedDriverId, setSelectedDriverId] = useState<string | undefined>();
  const [showDriverDetail, setShowDriverDetail] = useState(false);
  const [showTripForm, setShowTripForm] = useState(false);
  const [assignDriverId, setAssignDriverId] = useState<string | undefined>(undefined);
  const [focusedTripId, setFocusedTripId] = useState<string | undefined>();
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [viewCommand, setViewCommand] = useState<MapViewCommand | null>(null);
  const [refreshMessage, setRefreshMessage] = useState<string | null>(null);

  // Deep-link support: /live-map?trip=trip-001 focuses that trip on the map.
  useEffect(() => {
    const tripParam = searchParams.get('trip');
    if (tripParam && trips.some(t => t.id === tripParam)) {
      setFocusedTripId(tripParam);
    }
    // One-shot: intentional — only apply on first mount / param change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleFocusedTripChange = (tripId: string | undefined) => {
    setFocusedTripId(tripId);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (tripId) next.set('trip', tripId);
      else next.delete('trip');
      return next;
    }, { replace: true });
  };

  const handleShowTripOnMap = (trip: Trip) => {
    handleFocusedTripChange(trip.id);
  };

  const handleViewDriver = (driver: any) => {
    setSelectedDriverId(driver.id);
    setShowDriverDetail(true);
  };

  const handleMapMarkerClick = (marker: any) => {
    if (marker.type === 'driver' && marker.driverId) {
      const driver = drivers.find(d => d.id === marker.driverId);
      if (driver) handleViewDriver(driver);
    }
  };

  const handleCenterMap = () => {
    handleFocusedTripChange(undefined);
    setViewCommand({ type: 'center', id: Date.now() });
  };

  const handleRefreshPositions = () => {
    refreshDriverLocations();
    handleFocusedTripChange(undefined);
    setRefreshMessage('Fleet positions refreshed');
    // Wait for driver state to commit before fitting the map.
    window.setTimeout(() => setViewCommand({ type: 'refresh', id: Date.now() }), 100);
  };

  const driversOnMap = drivers.filter((d) => d.currentLocation);

  const handleAssignTrip = (driver: any) => {
    setAssignDriverId(driver?.id);
    setShowDriverDetail(false);
    setShowTripForm(true);
  };

  const handleTripSubmit = (tripData: Omit<Trip, 'id' | 'companyId' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    addTrip({ id: crypto.randomUUID(), companyId: company?.id || 'comp-001', ...tripData, createdAt: now, updatedAt: now });
    setShowTripForm(false);
    setAssignDriverId(undefined);
  };

  return (
    <Box sx={{ flexGrow: 1, p: 3, overflow: 'auto' }}>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>Live Fleet Map</Typography>
          <Typography variant="body1" color="text.secondary">
            Real-time driver positions • {driversOnMap.length} on map
            {' • '}
            {drivers.filter((d) => d.status === 'offline').length} offline
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Fit the map to all drivers">
            <Button variant="outlined" onClick={handleCenterMap} startIcon={<MyLocation />}>
              Center Fleet
            </Button>
          </Tooltip>
          <Tooltip title="Refresh driver GPS positions">
            <Button variant="outlined" onClick={handleRefreshPositions} startIcon={<Refresh />}>
              Refresh
            </Button>
          </Tooltip>
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }} sx={{ display: 'flex' }}>
          <Card sx={{ flex: 1, width: '100%', minHeight: 500, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <CardContent
              sx={{
                p: 0,
                '&:last-child': { pb: 0 },
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                minHeight: 500,
              }}
            >
              <LiveMapComponent
                drivers={drivers}
                trips={trips}
                selectedDriverId={selectedDriverId}
                focusedTripId={focusedTripId}
                onFocusedTripChange={handleFocusedTripChange}
                onMarkerClick={handleMapMarkerClick}
                onCenterMap={handleCenterMap}
                viewCommand={viewCommand}
                onRefreshPositions={refreshDriverLocations}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ mb: 3 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                <DirectionsCar sx={{ mr: 1, verticalAlign: 'middle', color: 'primary' }} /> Drivers
              </Typography>
              {drivers.map((driver) => (
                <Box key={driver.id} sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 1, cursor: 'pointer', borderRadius: 1, '&:hover': { backgroundColor: 'action.hover' } }} onClick={() => handleViewDriver(driver)}>
                  <Avatar
                    sx={{
                      width: 40,
                      height: 40,
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      backgroundColor: STATUS_COLORS[driver.status],
                      opacity: driver.status === 'offline' ? 0.85 : 1,
                    }}
                  >
                    {driver.name.split(' ').map((n) => n[0]).join('')}
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{driver.name}</Typography>
                    <Typography variant="caption" sx={{ color: STATUS_COLORS[driver.status] }}>
                      {STATUS_LABELS[driver.status] || driver.status}
                      {!driver.currentLocation ? ' • No location' : ''}
                    </Typography>
                  </Box>
                </Box>
              ))}
              {drivers.length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                  No drivers
                </Typography>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                Map Legend
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 16, height: 16, borderRadius: '50%', background: STATUS_COLORS.on_trip, boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
                  <Typography variant="body2">On Trip</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 16, height: 16, borderRadius: '50%', background: STATUS_COLORS.available, boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
                  <Typography variant="body2">Available</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 16, height: 16, borderRadius: '50%', background: STATUS_COLORS.break, boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
                  <Typography variant="body2">On Break</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 16, height: 16, borderRadius: '50%', background: STATUS_COLORS.offline, boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
                  <Typography variant="body2">Offline (last location)</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1, mt: 0.5 }}>Locations</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 16, height: 16, borderRadius: '50%', background: '#00695C' }} />
                  <Typography variant="body2">Pickup Location</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 16, height: 16, borderRadius: '50%', background: '#C62828' }} />
                  <Typography variant="body2">Delivery Location</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <DriverDetailDialog
        open={showDriverDetail}
        onClose={() => { setShowDriverDetail(false); setSelectedDriverId(undefined); }}
        driver={selectedDriverId ? drivers.find(d => d.id === selectedDriverId) || null : null}
        trips={trips}
        onAssignTrip={handleAssignTrip}
        onViewTrip={(trip) => setSelectedTrip(trip)}
        onShowTripOnMap={handleShowTripOnMap}
      />

      <TripDetailDialog
        open={!!selectedTrip}
        onClose={() => setSelectedTrip(null)}
        trip={selectedTrip ? trips.find(t => t.id === selectedTrip.id) || selectedTrip : null}
        driver={selectedTrip ? drivers.find(d => d.id === selectedTrip.driverId) || null : null}
        onShowOnMap={handleShowTripOnMap}
        onViewDriver={(driver) => { setSelectedDriverId(driver.id); setShowDriverDetail(true); }}
      />

      <TripForm
        open={showTripForm}
        onClose={() => { setShowTripForm(false); setAssignDriverId(undefined); }}
        onSubmit={handleTripSubmit}
        editingTrip={null}
        drivers={drivers}
        initialDriverId={assignDriverId}
      />

      <Snackbar
        open={!!refreshMessage}
        autoHideDuration={2500}
        onClose={() => setRefreshMessage(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setRefreshMessage(null)}>
          {refreshMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};