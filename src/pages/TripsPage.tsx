import React, { useState } from 'react';
import {
  Box, Card, CardContent, Typography, Button, Chip, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Tooltip, Avatar, TextField, InputAdornment
} from '@mui/material';
import Add from '@mui/icons-material/Add';
import Search from '@mui/icons-material/Search';
import Visibility from '@mui/icons-material/Visibility';
import Edit from '@mui/icons-material/Edit';
import Cancel from '@mui/icons-material/Cancel';
import Map from '@mui/icons-material/Map';
import DirectionsCar from '@mui/icons-material/DirectionsCar';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Schedule from '@mui/icons-material/Schedule';
import { useNavigate } from 'react-router-dom';
import { Snackbar, Alert } from '@mui/material';
import { Driver, Trip, TripStatus } from '../types';
import { useTrips } from '../hooks/useTrips';
import { useAuth } from '../hooks/useAuth';
import { TRIP_STATUS_LABELS } from '../data/mockData';
import { TripForm } from '../components/TripForm';
import { TripDetailDialog } from '../components/TripDetailDialog';
import { useTripRemainingKm } from '../hooks/useTripRemainingKm';

function TripDistanceCell({ trip, driver }: { trip: Trip; driver?: Driver | null }) {
  const remainingKm = useTripRemainingKm(trip, driver);
  return (
    <Box>
      <Typography variant="body2">{trip.distanceKm.toFixed(1)} km</Typography>
      <Typography variant="caption" color="text.secondary">
        {remainingKm == null ? 'Checking km left' : `${remainingKm.toFixed(1)} km left`}
      </Typography>
    </Box>
  );
}

const statusColors: Record<TripStatus, string> = {
  scheduled: '#1565C0',
  in_progress: '#00695C',
  completed: '#2E7D32',
  cancelled: '#C62828',
};

export const TripsPage: React.FC = () => {
  const navigate = useNavigate();
  const { company } = useAuth();
  const { trips, drivers, addTrip, updateTrip, deleteTrip } = useTrips();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TripStatus>('all');
  const [showTripForm, setShowTripForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message?: string }>({ open: false });

  const filteredTrips = trips
    .filter(t => {
      const matchesSearch = t.id.toLowerCase().includes(search.toLowerCase()) ||
        t.startLocation.address?.toLowerCase().includes(search.toLowerCase()) ||
        t.endLocation.address?.toLowerCase().includes(search.toLowerCase()) ||
        drivers.find(d => d.id === t.driverId)?.name.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => new Date(b.scheduledStartTime).getTime() - new Date(a.scheduledStartTime).getTime());

  const statusCounts = {
    all: trips.length,
    scheduled: trips.filter(t => t.status === 'scheduled').length,
    in_progress: trips.filter(t => t.status === 'in_progress').length,
    completed: trips.filter(t => t.status === 'completed').length,
    cancelled: trips.filter(t => t.status === 'cancelled').length,
  };

  const handleViewTrip = (trip: Trip) => {
    setSelectedTrip(trip);
  };

  const handleShowOnMap = (trip: Trip) => {
    navigate(`/live-map?trip=${encodeURIComponent(trip.id)}`);
  };

  const handleEditTrip = (trip: Trip) => {
    setEditingTrip(trip);
    setShowTripForm(true);
  };

  const handleDeleteTrip = (trip: Trip) => {
    if (window.confirm(`Cancel trip ${trip.id}? This cannot be undone.`)) {
      deleteTrip(trip.id);
    }
  };

  const handleTripSubmit = (tripData: Omit<Trip, 'id' | 'companyId' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    if (editingTrip) {
      updateTrip({ ...editingTrip, ...tripData, updatedAt: now });
    } else {
      addTrip({
        id: crypto.randomUUID(),
        companyId: company?.id || 'comp-001',
        ...tripData,
        createdAt: now,
        updatedAt: now,
      });
    }
    setShowTripForm(false);
    setEditingTrip(null);
  };

  const statusChips = [
    { value: 'all', label: 'All', count: statusCounts.all },
    { value: 'scheduled', label: 'Scheduled', count: statusCounts.scheduled, color: statusColors.scheduled },
    { value: 'in_progress', label: 'In Progress', count: statusCounts.in_progress, color: statusColors.in_progress },
    { value: 'completed', label: 'Completed', count: statusCounts.completed, color: statusColors.completed },
    { value: 'cancelled', label: 'Cancelled', count: statusCounts.cancelled, color: statusColors.cancelled },
  ];

  const getDriverName = (driverId: string) => drivers.find(d => d.id === driverId)?.name || 'Unknown';

  const getPayout = (trip: Trip) => trip.payoutType === 'per_km'
    ? `$${(trip.distanceKm * (trip.payoutPerKm || 0)).toFixed(2)}`
    : `$${trip.contractAmount?.toFixed(2)}`;

  return (
    <Box sx={{ flexGrow: 1, p: 3, overflow: 'auto' }}>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>Trip Management</Typography>
          <Typography variant="body1" color="text.secondary">
            {trips.length} total trips • {statusCounts.scheduled} scheduled • {statusCounts.in_progress} active • {statusCounts.completed} completed
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => { setEditingTrip(null); setShowTripForm(true); }}>
          Create Trip
        </Button>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
            {statusChips.map((chip) => (
              <Chip
                key={chip.value}
                label={`${chip.label} (${chip.count})`}
                variant={statusFilter === chip.value ? 'filled' : 'outlined'}
                color={statusFilter === chip.value ? 'primary' : 'default'}
                onClick={() => setStatusFilter(chip.value as 'all' | TripStatus)}
                sx={{ backgroundColor: statusFilter === chip.value ? undefined : `${chip.color}15`, borderColor: `${chip.color}40`, color: chip.color }}
              />
            ))}
          </Box>

          <Box sx={{ position: 'relative', maxWidth: 400 }}>
            <Search color="action" sx={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <TextField
              placeholder="Search trips by ID, location, driver..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              size="small"
              fullWidth
              sx={{ '& .MuiOutlinedInput-root': { paddingLeft: 40 } }}
            />
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: 0 }}>
          <TableContainer>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell style={{ width: 100 }}>ID</TableCell>
                  <TableCell>Driver</TableCell>
                  <TableCell style={{ width: 140 }}>Status</TableCell>
                  <TableCell>Pickup → Delivery</TableCell>
                  <TableCell style={{ width: 100 }}>Distance</TableCell>
                  <TableCell style={{ width: 140 }}>Scheduled</TableCell>
                  <TableCell style={{ width: 100 }}>Payout</TableCell>
                  <TableCell style={{ width: 100 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredTrips.map((trip) => (
                  <TableRow
                    key={trip.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => handleViewTrip(trip)}
                  >
                    <TableCell>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 500 }}>{trip.id}</Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Avatar sx={{ width: 32, height: 32, fontSize: '0.75rem', fontWeight: 600 }}>
                          {getDriverName(trip.driverId).split(' ').map(n => n[0]).join('')}
                        </Avatar>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>{getDriverName(trip.driverId)}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={TRIP_STATUS_LABELS[trip.status]}
                        size="small"
                        color="default"
                        sx={{
                          backgroundColor: `${statusColors[trip.status]}15`,
                          color: statusColors[trip.status],
                          borderColor: `${statusColors[trip.status]}40`,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{trip.startLocation.address?.split(',')[0] || 'Unknown'}</Typography>
                        <Typography variant="caption" color="text.secondary">{trip.endLocation.address?.split(',')[0] || 'Unknown'}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <TripDistanceCell trip={trip} driver={drivers.find((d) => d.id === trip.driverId)} />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{new Date(trip.scheduledStartTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Typography>
                      <Typography variant="caption" color="text.secondary">~{trip.estimatedDurationMinutes} min</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 500, color: 'success.main' }}>{getPayout(trip)}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {trip.payoutType === 'per_km' ? `${trip.payoutPerKm}/km` : 'Contract'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5 }} onClick={(e) => e.stopPropagation()}>
                        <Tooltip title="View details">
                          <IconButton size="small" onClick={() => handleViewTrip(trip)} aria-label="View trip">
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {trip.status === 'scheduled' && (
                          <>
                            <Tooltip title="Edit trip">
                              <IconButton size="small" onClick={() => handleEditTrip(trip)} aria-label="Edit trip">
                                <Edit fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Cancel trip">
                              <IconButton size="small" color="error" onClick={() => handleDeleteTrip(trip)} aria-label="Cancel trip">
                                <Cancel fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        <Tooltip title="Display on map">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => handleShowOnMap(trip)}
                            aria-label={`Display trip ${trip.id} on map`}
                          >
                            <Map fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredTrips.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                      No trips found matching your criteria.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <TripForm
        open={showTripForm}
        onClose={() => { setShowTripForm(false); setEditingTrip(null); }}
        onSubmit={handleTripSubmit}
        editingTrip={editingTrip}
        drivers={drivers}
      />

      <TripDetailDialog
        open={!!selectedTrip}
        onClose={() => setSelectedTrip(null)}
        trip={selectedTrip ? trips.find(t => t.id === selectedTrip.id) || selectedTrip : null}
        driver={selectedTrip ? drivers.find(d => d.id === selectedTrip.driverId) || null : null}
        onShowOnMap={handleShowOnMap}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
      >
        <Alert severity="info" onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};
