import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Grid,
  FormControl, InputLabel, Select, MenuItem, Typography, Box, Chip, Alert,
  Autocomplete, RadioGroup, Radio, FormControlLabel, Switch
} from '@mui/material';
import { Driver, Trip, Location, PayoutType } from '../types';
import { roadDistanceKm, straightLineKm } from '../lib/roadDistance';
import { geocodeAddress } from '../lib/placeName';

interface LocationOption {
  value: string;
  label: string;
  location: Location;
}

const locationOptions: LocationOption[] = [
  { value: 'brailaWarehouse', label: 'Braila Warehouse, Braila, Romania', location: { latitude: 45.2692, longitude: 27.9800, address: 'Braila Warehouse, Braila, Romania', timestamp: new Date().toISOString() } },
  { value: 'baldovinesti', label: 'Baldovinesti, Braila, Romania', location: { latitude: 45.3177, longitude: 27.9391, address: 'Baldovinesti, Braila, Romania', timestamp: new Date().toISOString() } },
  { value: 'galatiDepot', label: 'Galati Depot, Galati, Romania', location: { latitude: 45.4440, longitude: 28.0084, address: 'Galati Depot, Galati, Romania', timestamp: new Date().toISOString() } },
  { value: 'tulceaDepot', label: 'Tulcea Depot, Tulcea, Romania', location: { latitude: 45.1792, longitude: 28.8000, address: 'Tulcea Depot, Tulcea, Romania', timestamp: new Date().toISOString() } },
  { value: 'warehouseNYC', label: 'Apex Warehouse, Chelsea, Manhattan, NY', location: { latitude: 40.7505, longitude: -73.9934, address: 'Apex Warehouse, Chelsea, Manhattan, NY', timestamp: new Date().toISOString() } },
  { value: 'warehouseNJ', label: 'Apex Warehouse, Jersey City, NJ', location: { latitude: 40.7357, longitude: -74.1724, address: 'Apex Warehouse, Jersey City, NJ', timestamp: new Date().toISOString() } },
  { value: 'warehouseLI', label: 'Apex Warehouse, Huntington, Long Island, NY', location: { latitude: 40.7891, longitude: -73.1350, address: 'Apex Warehouse, Huntington, Long Island, NY', timestamp: new Date().toISOString() } },
  { value: 'clientA', label: 'Client A - Empire State Building, 350 5th Ave, NY', location: { latitude: 40.7484, longitude: -73.9857, address: 'Client A - Empire State Building, 350 5th Ave, NY', timestamp: new Date().toISOString() } },
  { value: 'clientB', label: 'Client B - Midtown Office, 120 E 42nd St, NY', location: { latitude: 40.7614, longitude: -73.9776, address: 'Client B - Midtown Office, 120 E 42nd St, NY', timestamp: new Date().toISOString() } },
  { value: 'clientC', label: 'Client C - JFK Cargo Terminal 4, Queens, NY', location: { latitude: 40.7282, longitude: -73.7949, address: 'Client C - JFK Cargo Terminal 4, Queens, NY', timestamp: new Date().toISOString() } },
  { value: 'clientD', label: 'Client D - Staten Island Distribution, 500 Bay St, NY', location: { latitude: 40.6892, longitude: -74.0445, address: 'Client D - Staten Island Distribution, 500 Bay St, NY', timestamp: new Date().toISOString() } },
  { value: 'clientE', label: 'Client E - Huntington Mall, 300 Walt Whitman Rd, NY', location: { latitude: 40.7891, longitude: -73.1350, address: 'Client E - Huntington Mall, 300 Walt Whitman Rd, NY', timestamp: new Date().toISOString() } },
  { value: 'clientF', label: 'Client F - Westchester Depot, 200 Westchester Ave, NY', location: { latitude: 41.0481, longitude: -73.8629, address: 'Client F - Westchester Depot, 200 Westchester Ave, NY', timestamp: new Date().toISOString() } },
  { value: 'clientG', label: 'Client G - Bryant Park Building, 42nd St & 6th Ave, NY', location: { latitude: 40.7549, longitude: -73.9840, address: 'Client G - Bryant Park Building, 42nd St & 6th Ave, NY', timestamp: new Date().toISOString() } },
];

interface TripFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (trip: Omit<Trip, 'id' | 'companyId' | 'createdAt' | 'updatedAt'>) => void;
  editingTrip?: Trip | null;
  drivers: Driver[];
  initialDriverId?: string;
}

export const TripForm: React.FC<TripFormProps> = ({ open, onClose, onSubmit, editingTrip, drivers, initialDriverId }) => {
  const [formData, setFormData] = useState<{
    driverId: string;
    startLocationKey: string;
    endLocationKey: string;
    customStartAddress: string;
    customEndAddress: string;
    payoutType: PayoutType;
    payoutPerKm: number;
    contractAmount: number;
    scheduledStartTime: string;
    scheduledEndTime: string;
    estimatedDurationMinutes: number;
    notes: string;
  }>({
    driverId: '',
    startLocationKey: 'brailaWarehouse',
    endLocationKey: 'galatiDepot',
    customStartAddress: '',
    customEndAddress: '',
    payoutType: 'per_km',
    payoutPerKm: 2.50,
    contractAmount: 100,
    scheduledStartTime: '',
    scheduledEndTime: '',
    estimatedDurationMinutes: 60,
    notes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [calculatedDistance, setCalculatedDistance] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (editingTrip) {
      const startKey = locationOptions.find(o => o.location.address === editingTrip.startLocation.address)?.value || 'brailaWarehouse';
      const endKey = locationOptions.find(o => o.location.address === editingTrip.endLocation.address)?.value || 'galatiDepot';
      
      setFormData({
        driverId: editingTrip.driverId,
        startLocationKey: startKey,
        endLocationKey: endKey,
        customStartAddress: '',
        customEndAddress: '',
        payoutType: editingTrip.payoutType,
        payoutPerKm: editingTrip.payoutPerKm || 2.50,
        contractAmount: editingTrip.contractAmount || 100,
        scheduledStartTime: editingTrip.scheduledStartTime.slice(0, 16),
        scheduledEndTime: editingTrip.scheduledEndTime.slice(0, 16),
        estimatedDurationMinutes: editingTrip.estimatedDurationMinutes,
        notes: editingTrip.notes || '',
      });
    } else {
      const now = new Date();
      const start = new Date(now.getTime() + 30 * 60000);
      const end = new Date(start.getTime() + 60 * 60000);
      setFormData(prev => ({
        ...prev,
        scheduledStartTime: start.toISOString().slice(0, 16),
        scheduledEndTime: end.toISOString().slice(0, 16),
        driverId: initialDriverId || drivers.find(d => d.status === 'available')?.id || '',
      }));
    }
  }, [editingTrip, drivers, initialDriverId]);

  useEffect(() => {
    const start = locationOptions.find(o => o.value === formData.startLocationKey)?.location;
    const end = locationOptions.find(o => o.value === formData.endLocationKey)?.location;
    if (start && end) {
      const fallback = straightLineKm(start, end);
      setCalculatedDistance(fallback);
      setFormData(prev => ({ ...prev, estimatedDurationMinutes: Math.round(fallback * 1.5) + 15 }));
      let cancelled = false;
      void roadDistanceKm(start, end).then((distance) => {
        if (cancelled) return;
        setCalculatedDistance(distance);
        setFormData(prev => ({ ...prev, estimatedDurationMinutes: Math.round(distance * 1.5) + 15 }));
      });
      return () => {
        cancelled = true;
      };
    }
  }, [formData.startLocationKey, formData.endLocationKey]);

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.driverId) newErrors.driverId = 'Driver is required';
    if (!formData.startLocationKey) newErrors.startLocationKey = 'Pickup location is required';
    if (!formData.endLocationKey) newErrors.endLocationKey = 'Delivery location is required';
    if (formData.scheduledStartTime >= formData.scheduledEndTime) newErrors.scheduledEndTime = 'End time must be after start time';
    if (formData.payoutType === 'per_km' && formData.payoutPerKm <= 0) newErrors.payoutPerKm = 'Rate must be greater than 0';
    if (formData.payoutType === 'contract' && formData.contractAmount <= 0) newErrors.contractAmount = 'Amount must be greater than 0';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const resolveStop = async (customAddress: string, key: string): Promise<Location | null> => {
    const preset = locationOptions.find(o => o.value === key);
    const typed = customAddress.trim();
    if (!typed || (preset && typed === preset.label)) return preset?.location || null;
    const found = await geocodeAddress(typed);
    if (!found) return null;
    return { ...found, timestamp: new Date().toISOString() };
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    setFormError('');

    const startLoc = await resolveStop(formData.customStartAddress, formData.startLocationKey);
    const endLoc = await resolveStop(formData.customEndAddress, formData.endLocationKey);
    if (!startLoc || !endLoc) {
      setSaving(false);
      setFormError('Could not find one of those addresses. Pick a listed stop or type a fuller address.');
      return;
    }
    const distanceKm = await roadDistanceKm(startLoc, endLoc);

    const tripData: Omit<Trip, 'id' | 'companyId' | 'createdAt' | 'updatedAt'> = {
      driverId: formData.driverId,
      status: 'scheduled',
      startLocation: startLoc,
      endLocation: endLoc,
      distanceKm,
      payoutType: formData.payoutType,
      payoutPerKm: formData.payoutType === 'per_km' ? formData.payoutPerKm : undefined,
      contractAmount: formData.payoutType === 'contract' ? formData.contractAmount : undefined,
      estimatedDurationMinutes: formData.estimatedDurationMinutes,
      scheduledStartTime: new Date(formData.scheduledStartTime).toISOString(),
      scheduledEndTime: new Date(formData.scheduledEndTime).toISOString(),
      notes: formData.notes,
    };

    onSubmit(tripData);
    setSaving(false);
    onClose();
  };

  const availableDrivers = drivers.filter(d => d.status === 'available' || editingTrip?.driverId === d.id);

  const estimatedPayout = formData.payoutType === 'per_km'
    ? calculatedDistance * formData.payoutPerKm
    : formData.contractAmount;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      slotProps={{
        paper: { sx: { borderRadius: 2, maxHeight: '90vh', overflow: 'auto' } }
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" component="span">{editingTrip ? 'Edit Trip' : 'Create New Trip'}</Typography>
        <Chip
          label={`~${calculatedDistance.toFixed(1)} km • ~${formData.estimatedDurationMinutes} min`}
          size="small"
          variant="outlined"
          color="primary"
        />
      </DialogTitle>

      <DialogContent dividers sx={{ p: 0 }}>
        <Box sx={{ p: 3 }}>
          {formError && <Alert severity="error" sx={{ mb: 2, borderRadius: 1 }}>{formError}</Alert>}
          <Alert severity="info" sx={{ mb: 3, borderRadius: 1 }}>
            <strong>Estimated Payout:</strong> ${estimatedPayout.toFixed(2)} ({formData.payoutType === 'per_km' ? `${calculatedDistance.toFixed(1)} km × $${formData.payoutPerKm}/km` : `Contract: $${formData.contractAmount}`})
          </Alert>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Autocomplete
                options={availableDrivers}
                getOptionLabel={(d) => d.name}
                value={formData.driverId ? availableDrivers.find(d => d.id === formData.driverId) : null}
                onChange={(_, v) => handleChange('driverId', v?.id || '')}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Assign Driver *"
                    error={!!errors.driverId}
                    helperText={errors.driverId}
                    fullWidth
                    size="small"
                  />
                )}
                disabled={!!editingTrip}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth size="small" error={!!errors.payoutType}>
                <InputLabel>Payout Type</InputLabel>
                <Select
                  value={formData.payoutType}
                  label="Payout Type"
                  onChange={(e) => handleChange('payoutType', e.target.value as PayoutType)}
                >
                  <MenuItem value="per_km">Per Kilometer</MenuItem>
                  <MenuItem value="contract">Contract (Flat Rate)</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <Autocomplete
                options={locationOptions}
                getOptionLabel={(o: LocationOption | string) => typeof o === 'string' ? o : o.label}
                value={formData.startLocationKey ? locationOptions.find(o => o.value === formData.startLocationKey) : null}
                onChange={(_, v) => handleChange('startLocationKey', (v as LocationOption)?.value || 'brailaWarehouse')}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Pickup Location *"
                    error={!!errors.startLocationKey}
                    helperText={errors.startLocationKey}
                    fullWidth
                    size="small"
                  />
                )}
                freeSolo
                onInputChange={(_, v) => handleChange('customStartAddress', v)}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <Autocomplete
                options={locationOptions}
                getOptionLabel={(o: LocationOption | string) => typeof o === 'string' ? o : o.label}
                value={formData.endLocationKey ? locationOptions.find(o => o.value === formData.endLocationKey) : null}
                onChange={(_, v) => handleChange('endLocationKey', (v as LocationOption)?.value || 'galatiDepot')}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Delivery Location *"
                    error={!!errors.endLocationKey}
                    helperText={errors.endLocationKey}
                    fullWidth
                    size="small"
                  />
                )}
                freeSolo
                onInputChange={(_, v) => handleChange('customEndAddress', v)}
              />
            </Grid>

            {formData.payoutType === 'per_km' && (
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  type="number"
                  label="Rate per km ($)"
                  value={formData.payoutPerKm}
                  onChange={(e) => handleChange('payoutPerKm', parseFloat(e.target.value) || 0)}
                  error={!!errors.payoutPerKm}
                  helperText={errors.payoutPerKm}
                  fullWidth
                  size="small"
                  sx={{ '& .MuiInputBase-input': { MozAppearance: 'textfield' } }}
                />
              </Grid>
            )}

            {formData.payoutType === 'contract' && (
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  type="number"
                  label="Contract Amount ($)"
                  value={formData.contractAmount}
                  onChange={(e) => handleChange('contractAmount', parseFloat(e.target.value) || 0)}
                  error={!!errors.contractAmount}
                  helperText={errors.contractAmount}
                  fullWidth
                  size="small"
                  sx={{ '& .MuiInputBase-input': { MozAppearance: 'textfield' } }}
                />
              </Grid>
            )}

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                type="datetime-local"
                label="Scheduled Start Time *"
                value={formData.scheduledStartTime}
                onChange={(e) => handleChange('scheduledStartTime', e.target.value)}
                error={!!errors.scheduledStartTime}
                helperText={errors.scheduledStartTime}
                fullWidth
                size="small"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                type="datetime-local"
                label="Scheduled End Time *"
                value={formData.scheduledEndTime}
                onChange={(e) => handleChange('scheduledEndTime', e.target.value)}
                error={!!errors.scheduledEndTime}
                helperText={errors.scheduledEndTime}
                fullWidth
                size="small"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                type="number"
                label="Estimated Duration (minutes)"
                value={formData.estimatedDurationMinutes}
                onChange={(e) => handleChange('estimatedDurationMinutes', parseInt(e.target.value) || 0)}
                fullWidth
                size="small"
                sx={{ '& .MuiInputBase-input': { MozAppearance: 'textfield' } }}
              />
            </Grid>

            <Grid size={12}>
              <TextField
                multiline
                rows={3}
                label="Notes"
                value={formData.notes}
                onChange={(e) => handleChange('notes', e.target.value)}
                fullWidth
                size="small"
                placeholder="Special instructions, handling requirements, etc."
              />
            </Grid>
          </Grid>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, pt: 0 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={() => void handleSubmit()} disabled={saving || (open && !editingTrip && !availableDrivers.length)}>
          {saving ? 'Saving…' : editingTrip ? 'Update Trip' : 'Create Trip'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};