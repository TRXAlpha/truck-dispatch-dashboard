import React, { useState } from 'react';
import { Box, Card, CardContent, Typography, Button, Chip, Avatar, TextField, Tooltip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { Add, Search, DirectionsCar, Person, Map, Visibility, LocalShipping } from '@mui/icons-material';
import { Driver, DriverStatus } from '../types';
import { useTrips } from '../hooks/useTrips';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { DriverDetailDialog } from '../components/DriverDetailDialog';
import { TripForm } from '../components/TripForm';
import { TripDetailDialog } from '../components/TripDetailDialog';
import { STATUS_LABELS, STATUS_COLORS } from '../data/mockData';
import { Trip } from '../types';

export const DriversPage: React.FC = () => {
  const navigate = useNavigate();
  const { company, usingSupabase } = useAuth();
  const { trips, drivers, addTrip, addDriver, updateTrip } = useTrips();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DriverStatus>('all');
  const [showDriverDetail, setShowDriverDetail] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [showTripForm, setShowTripForm] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLicense, setNewLicense] = useState('');
  const [adding, setAdding] = useState(false);

  const filteredDrivers = drivers.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.phone.includes(search) ||
      d.status.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusCounts = {
    all: drivers.length,
    available: drivers.filter(d => d.status === 'available').length,
    on_trip: drivers.filter(d => d.status === 'on_trip').length,
    break: drivers.filter(d => d.status === 'break').length,
    offline: drivers.filter(d => d.status === 'offline').length,
  };

  const handleViewDriver = (driver: Driver) => {
    setSelectedDriver(driver);
    setShowDriverDetail(true);
  };

  const handleAssignTrip = (driver: Driver) => {
    setSelectedDriver(driver);
    setEditingTrip(null);
    setShowTripForm(true);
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
    { value: 'available', label: 'Available', count: statusCounts.available, color: STATUS_COLORS.available },
    { value: 'on_trip', label: 'On Trip', count: statusCounts.on_trip, color: STATUS_COLORS.on_trip },
    { value: 'break', label: 'On Break', count: statusCounts.break, color: STATUS_COLORS.break },
    { value: 'offline', label: 'Offline', count: statusCounts.offline, color: STATUS_COLORS.offline },
  ];

  return (
    <Box sx={{ flexGrow: 1, p: 3, overflow: 'auto' }}>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>Driver Management</Typography>
          <Typography variant="body1" color="text.secondary">
            {drivers.length} drivers • {statusCounts.available} available • {statusCounts.on_trip} on trip
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="outlined" startIcon={<Person />} onClick={() => setShowAddDriver(true)}>
            Add Driver
          </Button>
          <Tooltip title="Create new trip for available driver">
            <Button variant="contained" startIcon={<Add />} onClick={() => { setEditingTrip(null); setShowTripForm(true); }}>Assign Trip</Button>
          </Tooltip>
        </Box>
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
                onClick={() => setStatusFilter(chip.value as 'all' | DriverStatus)}
                sx={{ backgroundColor: statusFilter === chip.value ? undefined : `${chip.color}15`, borderColor: `${chip.color}40`, color: chip.color }}
              />
            ))}
          </Box>

          <Box sx={{ position: 'relative', maxWidth: 400 }}>
            <Search color="action" sx={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <TextField
              placeholder="Search drivers by name, phone, or status..."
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
          {filteredDrivers.map((driver) => (
            <Box
              key={driver.id}
              sx={{
                display: 'flex', alignItems: 'center', gap: 2, p: 2,
                borderBottom: `1px solid`, borderColor: 'divider',
                '&:hover': { backgroundColor: 'action.hover' },
                '&:last-child': { borderBottom: 0 },
              }}
            >
              <Avatar
                sx={{ width: 48, height: 48, fontSize: '1.125rem', fontWeight: 600 }}
                style={{ background: `hsl(${driver.id.charCodeAt(3) * 10 % 360}, 60%, 45%)` }}
              >
                {driver.name.split(' ').map(n => n[0]).join('')}
              </Avatar>

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 0.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{driver.name}</Typography>
                  <Chip
                    label={STATUS_LABELS[driver.status]}
                    size="small"
                    color="default"
                    sx={{
                      backgroundColor: `${STATUS_COLORS[driver.status]}15`,
                      color: STATUS_COLORS[driver.status],
                      borderColor: `${STATUS_COLORS[driver.status]}40`,
                    }}
                  />
                  {driver.vehicleId && (
                    <Chip label={driver.vehicleId} size="small" variant="outlined" icon={<DirectionsCar fontSize="small" />} />
                  )}
                </Box>
                <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                  <Typography variant="body2" color="text.secondary">
                    <Person sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 16 }} /> {driver.phone}
                  </Typography>
                  {driver.currentLocation && (
                    <Typography variant="body2" color="text.secondary">
                      <Map sx={{ mr: 0.5, verticalAlign: 'middle', fontSize: 16 }} />
                      {driver.currentLocation.address?.split(',')[0]}
                    </Typography>
                  )}
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 1 }}>
                <Tooltip title="View details">
                  <IconButton onClick={() => handleViewDriver(driver)} aria-label="View driver">
                    <Visibility />
                  </IconButton>
                </Tooltip>
                {driver.status === 'available' && (
                  <Tooltip title="Assign trip">
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<LocalShipping />}
                      onClick={() => handleAssignTrip(driver)}
                    >
                      Assign
                    </Button>
                  </Tooltip>
                )}
              </Box>
            </Box>
          ))}

          {filteredDrivers.length === 0 && (
            <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
              <Person sx={{ fontSize: 48, mb: 2, display: 'block', opacity: 0.5 }} />
              <Typography variant="h6" gutterBottom>No drivers found</Typography>
              <Typography variant="body2">Try adjusting your search or filter</Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      <DriverDetailDialog
        open={showDriverDetail}
        onClose={() => { setShowDriverDetail(false); setSelectedDriver(null); }}
        driver={selectedDriver}
        trips={trips}
        onAssignTrip={handleAssignTrip}
        onViewTrip={(trip) => setSelectedTrip(trip)}
        onShowTripOnMap={(trip) => navigate(`/live-map?trip=${encodeURIComponent(trip.id)}`)}
      />

      <TripDetailDialog
        open={!!selectedTrip}
        onClose={() => setSelectedTrip(null)}
        trip={selectedTrip ? trips.find(t => t.id === selectedTrip.id) || selectedTrip : null}
        driver={selectedTrip ? drivers.find(d => d.id === selectedTrip.driverId) || null : null}
        onShowOnMap={(trip) => navigate(`/live-map?trip=${encodeURIComponent(trip.id)}`)}
        onViewDriver={(driver) => { setSelectedDriver(driver); setShowDriverDetail(true); }}
      />

      <TripForm
        open={showTripForm}
        onClose={() => { setShowTripForm(false); setEditingTrip(null); }}
        onSubmit={handleTripSubmit}
        editingTrip={editingTrip}
        drivers={drivers}
        initialDriverId={selectedDriver?.id}
      />

      <Dialog open={showAddDriver} onClose={() => setShowAddDriver(false)} fullWidth maxWidth="xs">
        <DialogTitle>Add driver</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            {usingSupabase
              ? 'The Android app signs in with this phone number and the company security code.'
              : 'Saved in this browser. Connect Supabase so the Android app can use the same driver.'}
          </Typography>
          <TextField label="Name" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus />
          <TextField
            label="Phone"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="0729718100"
            helperText="Driver app login. Spaces and +40 prefixes still match."
          />
          <TextField label="License (optional)" value={newLicense} onChange={(e) => setNewLicense(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddDriver(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={adding || !newName.trim() || !newPhone.trim()}
            onClick={async () => {
              setAdding(true);
              const ok = await addDriver({ name: newName, phone: newPhone, licenseNumber: newLicense });
              setAdding(false);
              if (ok) {
                setShowAddDriver(false);
                setNewName('');
                setNewPhone('');
                setNewLicense('');
              }
            }}
          >
            Save driver
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};