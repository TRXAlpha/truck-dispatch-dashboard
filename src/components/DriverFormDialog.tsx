import React, { useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography,
} from '@mui/material';
import { Driver } from '../types';
import type { DriverInput, DriverResult } from '../hooks/useTrips';

interface DriverFormDialogProps {
  open: boolean;
  /** null = add a new driver. */
  driver: Driver | null;
  usingSupabase: boolean;
  onClose: () => void;
  onSave: (input: DriverInput) => Promise<DriverResult>;
  onRemove: (driver: Driver) => Promise<DriverResult>;
  /** Finished (completed or cancelled) trips of this driver: deleted with the driver. */
  finishedTripCount?: number;
  /** Called with the saved driver after a successful save. */
  onSaved: (driver: Driver, isNew: boolean) => void;
}

/** Add or edit a driver. Shows the reason when a save fails. */
export const DriverFormDialog: React.FC<DriverFormDialogProps> = ({
  open, driver, usingSupabase, onClose, onSave, onRemove, onSaved, finishedTripCount = 0,
}) => {
  // The page remounts this dialog (key) for each open, so initial state is enough.
  const [name, setName] = useState(driver?.name ?? '');
  const [phone, setPhone] = useState(driver?.phone ?? '');
  const [license, setLicense] = useState(driver?.licenseNumber ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const isNew = !driver;

  const save = async () => {
    setBusy(true);
    setError(null);
    const result = await onSave({ name, phone, licenseNumber: license });
    setBusy(false);
    if (result.error || !result.driver) {
      setError(result.error ?? 'Could not save.');
      return;
    }
    onSaved(result.driver, isNew);
  };

  const remove = async () => {
    if (!driver) return;
    if (!confirmRemove) {
      setConfirmRemove(true);
      return;
    }
    setBusy(true);
    const result = await onRemove(driver);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      setConfirmRemove(false);
      return;
    }
    onClose();
  };

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle>{isNew ? 'Add driver' : `Edit ${driver.name}`}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
        <Typography variant="body2" color="text.secondary">
          {usingSupabase
            ? 'The driver signs in to the app with this phone number and your company code.'
            : 'Saved in this browser only. Connect Supabase so the driver app can sign in.'}
        </Typography>
        <TextField
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          required
        />
        <TextField
          label="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="0712 345 678"
          required
          helperText="The driver's own phone. Spaces and +40 are fine."
          slotProps={{ htmlInput: { inputMode: 'tel' } }}
        />
        <TextField label="License (optional)" value={license} onChange={(e) => setLicense(e.target.value)} />
        {error && <Alert severity="error">{error}</Alert>}
        {confirmRemove && (
          <Alert severity="warning">
            {finishedTripCount > 0
              ? `This also deletes ${finishedTripCount} finished trip(s) and their GPS history.`
              : 'The driver can no longer sign in to the app.'}
          </Alert>
        )}
        {!isNew && driver.status === 'on_trip' && (
          <Alert severity="info">
            Phone changes apply at the next sign-in. The driver is on a trip now.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between', px: 3, pb: 2 }}>
        <Box>
          {!isNew && (
            <Button color="error" onClick={remove} disabled={busy}>
              {confirmRemove ? 'Click again to remove' : 'Remove driver'}
            </Button>
          )}
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={busy || !name.trim() || !phone.trim()}>
            {isNew ? 'Save driver' : 'Save changes'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
};
