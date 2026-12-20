import React, { useState } from 'react';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Step, StepContent, StepLabel,
  Stepper, TextField, Typography,
} from '@mui/material';
import { ContentCopy, Sms, WhatsApp } from '@mui/icons-material';
import { Driver } from '../types';
import { inviteMessage } from '../lib/driverInvite';

interface DriverInviteDialogProps {
  open: boolean;
  driver: Driver | null;
  companyCode: string;
  /** True right after the driver was added. */
  justAdded?: boolean;
  onClose: () => void;
}

/** Tells the dispatcher how to get a driver onto the app, with a ready message. */
export const DriverInviteDialog: React.FC<DriverInviteDialogProps> = ({
  open, driver, companyCode, justAdded, onClose,
}) => {
  const [copied, setCopied] = useState(false);
  if (!driver) return null;

  const message = inviteMessage(driver, companyCode);
  const encoded = encodeURIComponent(message);
  // wa.me needs an international number. Without a + prefix, let the
  // dispatcher pick the contact in WhatsApp instead of guessing a country.
  const whatsappUrl = driver.phone.startsWith('+')
    ? `https://wa.me/${driver.phone.replace(/\D/g, '')}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
  const smsUrl = `sms:${driver.phone}?body=${encoded}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {justAdded ? `${driver.name} is added. Now get them on the app` : `Send the app to ${driver.name}`}
      </DialogTitle>
      <DialogContent>
        <Stepper orientation="vertical" activeStep={-1} sx={{ mb: 2 }}>
          <Step expanded>
            <StepLabel>Send the driver this message</StepLabel>
            <StepContent>
              <Typography variant="body2" color="text.secondary">
                It has the app link, your company code and their phone number.
              </Typography>
            </StepContent>
          </Step>
          <Step expanded>
            <StepLabel>The driver installs the app and signs in</StepLabel>
            <StepContent>
              <Typography variant="body2" color="text.secondary">
                Company code <b>{companyCode}</b>, phone <b>{driver.phone}</b>. Android may ask to
                allow installs from the browser.
              </Typography>
            </StepContent>
          </Step>
          <Step expanded>
            <StepLabel>Assign a trip</StepLabel>
            <StepContent>
              <Typography variant="body2" color="text.secondary">
                It shows in the driver's app within a few seconds. When the driver taps Start trip,
                their position appears on the live map.
              </Typography>
            </StepContent>
          </Step>
        </Stepper>
        <TextField
          label="Message"
          value={message}
          multiline
          fullWidth
          minRows={5}
          slotProps={{ input: { readOnly: true } }}
        />
        <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
          <Button variant="contained" startIcon={<ContentCopy />} onClick={copy}>
            {copied ? 'Copied' : 'Copy message'}
          </Button>
          <Button variant="outlined" startIcon={<WhatsApp />} href={whatsappUrl} target="_blank" rel="noopener">
            WhatsApp
          </Button>
          <Button variant="outlined" startIcon={<Sms />} href={smsUrl}>
            SMS
          </Button>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Done</Button>
      </DialogActions>
    </Dialog>
  );
};
