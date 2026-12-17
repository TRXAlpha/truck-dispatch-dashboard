import React, { useState, useEffect, useCallback } from 'react';
import { Box, Card, CardContent, Typography, Button, Tooltip, Snackbar, Alert } from '@mui/material';
import Add from '@mui/icons-material/Add';
import Refresh from '@mui/icons-material/Refresh';
import DirectionsCar from '@mui/icons-material/DirectionsCar';
import Map from '@mui/icons-material/Map';
import ViewList from '@mui/icons-material/ViewList';
import { useAuth } from '../hooks/useAuth';
import { useTrips } from '../hooks/useTrips';
import { StatsCards } from '../components/StatsCards';
import { DriverTable } from '../components/DriverTable';
import { LiveMap } from '../components/LiveMap';
import { TripCalendar } from '../components/TripCalendar';
import { useNavigate } from 'react-router-dom';
import { TripForm } from '../components/TripForm';
import { DriverDetailDialog } from '../components/DriverDetailDialog';
import { TripDetailDialog } from '../components/TripDetailDialog';
import { Trip } from '../types';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { company, usingSupabase } = useAuth();
  const { trips, drivers, addTrip, updateTrip, deleteTrip, error, lastSyncedAt } = useTrips();
  const [snackbar, setSnackbar] = useState<{ open: boolean; message?: string; severity?: 'success' | 'info' | 'error' }>({ open: false });
  const [selectedDriver, setSelectedDriver] = useState<any | null>(null);
  const [showDriverDetail, setShowDriverDetail] = useState(false);
  const [showTripForm, setShowTripForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState<any | null>(null);
  const [selectedTrip, setSelectedTrip] = useState<any | null>(null);
  const [showTripDetail, setShowTripDetail] = useState(false);
  const [stats, setStats] = useState<{
    totalDrivers: number;
    activeTrips: number;
    availableDrivers: number;
    completedToday: number;
    totalDistanceToday: number;
    totalRevenueToday: number;
  }>({
    totalDrivers: drivers.length,
    activeTrips: trips.filter((t) => t.status === 'in_progress').length,
    availableDrivers: drivers.filter((d) => d.status === 'available').length,
    completedToday: trips.filter(
      (t) =>
        t.status === 'completed' && t.actualEndTime && new Date(t.actualEndTime).toDateString() === new Date().toDateString()
    ).length,
    totalDistanceToday:
      trips
        .filter((t) => t.status === 'in_progress')
        .reduce((sum, t) => sum + t.distanceKm, 0),
    totalRevenueToday: trips
      .filter((t) => t.status === 'in_progress').reduce((sum, t) => sum + (t.payoutType === 'per_km' ? t.distanceKm * (t.payoutPerKm || 0) : t.contractAmount || 0), 0),
  });

  // Live GPS simulation runs in the TripsProvider context; this page only
  // refreshes stats (below) when trips/drivers change. No setState needed here.

  const refreshStats = useCallback(() => {
    setStats({
      totalDrivers: drivers.length,
      activeTrips: trips.filter((t) => t.status === 'in_progress').length,
      availableDrivers: drivers.filter((d) => d.status === 'available').length,
      completedToday: trips.filter(
        (t) =>
          t.status === 'completed' && t.actualEndTime && new Date(t.actualEndTime).toDateString() === new Date().toDateString()
      ).length,
      totalDistanceToday:
        trips
          .filter((t) => t.status === 'in_progress')
          .reduce((sum, t) => sum + t.distanceKm, 0),
      totalRevenueToday: trips
        .filter((t) => t.status === 'in_progress').reduce((sum, t) => sum + (t.payoutType === 'per_km' ? t.distanceKm * (t.payoutPerKm || 0) : t.contractAmount || 0), 0),
    });
  }, [drivers, trips]);

  useEffect(() => {
    refreshStats();
  }, [drivers, trips]);

  const handleViewDriver = (driver: any) => {
    setSelectedDriver(driver);
    setShowDriverDetail(true);
  };

  const handleAssignTrip = (driver: any) => {
    setSelectedDriver(driver);
    if (driver) setShowDriverDetail(false);
    setEditingTrip(null);
    setShowTripForm(true);
  };

  const handleNewTrip = () => {
    setEditingTrip(null);
    setShowTripForm(true);
  };

  const handleViewTrip = (trip: any) => {
    if (!trip) return;
    setSelectedTrip(trip);
    setShowTripDetail(true);
  };

  const handleShowTripOnMap = (trip: any) => {
    if (!trip) return;
    navigate(`/live-map?trip=${encodeURIComponent(trip.id)}`);
  };

  const handleEditTrip = (trip: any) => {
    setEditingTrip(trip);
    setShowTripForm(true);
  };

  const handleDeleteTrip = (tripId: string) => {
    deleteTrip(tripId);
    setSnackbar({ open: true, message: 'Trip cancelled', severity: 'info' });
  };

  const handleTripSubmit = (tripData: Omit<Trip, 'id' | 'companyId' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    if (editingTrip) {
      updateTrip({ ...editingTrip, ...tripData, updatedAt: now });
      setSnackbar({ open: true, message: 'Trip updated', severity: 'success' });
    } else {
      addTrip({
        id: crypto.randomUUID(),
        companyId: company?.id || 'comp-001',
        ...tripData,
        createdAt: now,
        updatedAt: now,
      });
      setSnackbar({ open: true, message: 'Trip assigned', severity: 'success' });
    }
    setShowTripForm(false);
    setEditingTrip(null);
  };

  return (
    <Box sx={{ flexGrow: 1, p: 3, overflow: 'auto' }}>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>
            Dispatcher Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {company?.name} • {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </Typography>
          {usingSupabase && (
            <Typography variant="caption" color="text.secondary">
              Shared with the Android driver app
              {lastSyncedAt ? ` • synced ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}
            </Typography>
          )}
          {error && (
            <Typography variant="caption" color="error" sx={{ display: 'block' }}>
              {error}
            </Typography>
          )}
        </Box>
        <Tooltip title="Create new trip">
          <Button variant="contained" startIcon={<Add />} onClick={handleNewTrip} sx={{ height: 48 }}>
            New Trip
          </Button>
        </Tooltip>
      </Box>

      <StatsCards stats={stats} />

      <Card sx={{ mb: 3, overflow: 'hidden' }} id="dashboard-map">
        <CardContent
          sx={{
            p: 0,
            '&:last-child': { pb: 0 },
            height: 500,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <LiveMap
            drivers={drivers}
            trips={trips}
            selectedDriverId={selectedDriver?.id}
            focusedTripId={selectedTrip?.id}
            onFocusedTripChange={(tripId) => {
              setSelectedTrip(tripId ? trips.find(t => t.id === tripId) || null : null);
            }}
            onMarkerClick={(marker: any) => {
              if (marker?.driverId) {
                const d = drivers.find(x => x.id === marker.driverId);
                if (d) handleViewDriver(d);
              }
            }}
            onCenterMap={() => {}}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: 2 }}>
          <DriverTable
            drivers={drivers}
            onViewDriver={handleViewDriver}
            onAssignTrip={handleAssignTrip}
          />
        </CardContent>
      </Card>

      <Card sx={{ mt: 3 }}>
        <CardContent sx={{ p: 2 }}>
          <TripCalendar
            trips={trips}
            onViewTrip={handleViewTrip}
            onEditTrip={handleEditTrip}
            onDeleteTrip={handleDeleteTrip}
            onShowTripOnMap={handleShowTripOnMap}
          />
        </CardContent>
      </Card>

      <DriverDetailDialog
        open={showDriverDetail}
        onClose={() => { setShowDriverDetail(false); setSelectedDriver(null); }}
        driver={selectedDriver}
        trips={trips}
        onAssignTrip={handleAssignTrip}
        onViewTrip={handleViewTrip}
        onShowTripOnMap={handleShowTripOnMap}
      />

      <TripForm
        open={showTripForm}
        onClose={() => { setShowTripForm(false); setEditingTrip(null); }}
        onSubmit={handleTripSubmit}
        editingTrip={editingTrip}
        drivers={drivers}
        initialDriverId={selectedDriver?.id}
      />

      <TripDetailDialog
        open={showTripDetail}
        onClose={() => { setShowTripDetail(false); setSelectedTrip(null); }}
        trip={selectedTrip ? trips.find(t => t.id === selectedTrip.id) || selectedTrip : null}
        driver={selectedTrip ? drivers.find(d => d.id === selectedTrip.driverId) || null : null}
        onShowOnMap={handleShowTripOnMap}
        onViewDriver={(driver) => { setSelectedDriver(driver); setShowDriverDetail(true); }}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>
        <Alert severity={snackbar.severity || 'info'} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};