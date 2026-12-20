import React, { useState } from 'react';
import {
  Box, Card, CardContent, TextField, Button, Typography,
  Alert, IconButton, CircularProgress
} from '@mui/material';
import { Visibility, VisibilityOff, LockOutlined, Business } from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

export const LoginPage: React.FC = () => {
  const { login, createCompany, isLoading: authLoading, usingSupabase } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'create'>('signin');
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      if (mode === 'create') {
        const failure = await createCompany(companyName, code);
        if (failure) setError(failure);
        else navigate('/', { replace: true });
      } else {
        const success = await login(code.trim().toUpperCase());
        if (!success) {
          setError('Invalid security code. Please check with your administrator.');
        } else {
          navigate('/', { replace: true });
        }
      }
    } catch {
      setError('Cannot reach the database. Check the Supabase URL and that the project is running.');
    }
    setIsSubmitting(false);
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #F5F7FA 0%, #E8ECF4 100%)',
        p: 2,
      }}
    >
      <Card sx={{ maxWidth: 420, width: '100%', boxShadow: '0 20px 40px rgba(0,0,0,0.08)' }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Box
              sx={{
                width: 64, height: 64, borderRadius: 16, margin: '0 auto 24px',
                background: 'linear-gradient(135deg, #1565C0 0%, #00695C 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white', fontSize: '1.5rem', fontWeight: 700,
              }}
            >
              <Business />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Dispatcher Dashboard
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
              {mode === 'create'
                ? 'Create a company. Drivers sign in on the phone with this security code.'
                : 'Enter your company security code to access the fleet dashboard'}
            </Typography>
          </Box>

          <form onSubmit={handleSubmit}>
            {error && (
              <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>
            )}

            {mode === 'create' && (
              <TextField
                fullWidth
                label="Company name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g., Braila Freight"
                autoFocus
                size="small"
                margin="normal"
                disabled={isSubmitting}
              />
            )}

            <TextField
              fullWidth
              label="Security Code"
              type={showCode ? 'text' : 'password'}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g., APEX-2024"
              autoComplete="off"
              autoFocus={mode === 'signin'}
              size="small"
              margin="normal"
              sx={{ '& .MuiOutlinedInput-root': { fontSize: '1.1rem', letterSpacing: '0.05em' } }}
              disabled={isSubmitting}
              helperText={mode === 'create' ? 'Drivers type this code in the Android app.' : undefined}
            />

            {mode === 'signin' && (
              <TextField
                fullWidth
                label="Phone Number"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555-123-4567"
                size="small"
                margin="normal"
                sx={{ '& .MuiOutlinedInput-root': { fontSize: '1.1rem', letterSpacing: '0.05em', textAlign: 'left' } }}
                disabled={isSubmitting}
              />
            )}

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
              <IconButton
                onClick={() => setShowCode(!showCode)}
                aria-label={showCode ? 'Hide code' : 'Show code'}
              >
                {showCode ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </Box>

            <Button
              type="submit"
              fullWidth
              size="large"
              variant="contained"
              disabled={isSubmitting || authLoading || code.length < 4 || (mode === 'create' && companyName.trim().length < 2)}
              sx={{ mt: 3, py: 1.5, fontSize: '1rem' }}
            >
              {isSubmitting ? <CircularProgress size={24} color="inherit" /> : mode === 'create' ? 'Create company' : 'Access Dashboard'}
            </Button>
            <Button
              fullWidth
              sx={{ mt: 1 }}
              onClick={() => {
                setMode(mode === 'create' ? 'signin' : 'create');
                setError('');
              }}
            >
              {mode === 'create' ? 'Already have a company? Sign in' : 'Create a new company'}
            </Button>
          </form>

          <Box sx={{ mt: 4, p: 2, borderRadius: 2, backgroundColor: 'action.hover' }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              {usingSupabase
                ? 'Existing demo company:'
                : 'Demo codes (mock mode — set VITE_SUPABASE_* to the hosted Supabase project so the phone can connect from any network):'}
            </Typography>
            <Typography variant="caption" color="text.primary" sx={{ display: 'block' }}>
              {usingSupabase
                ? 'APEX-2024'
                : 'APEX-2024  |  TRUCK-7890  |  HAUL-4455'}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};