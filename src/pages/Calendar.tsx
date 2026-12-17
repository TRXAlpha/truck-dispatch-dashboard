import React, { useMemo, useState } from 'react';
import moment from 'moment';
import { alpha, Box, Card, CardContent, Typography, Grid, Chip, useTheme } from '@mui/material';
import { Schedule, DirectionsCar, Person, Map, CheckCircle, Event } from '@mui/icons-material';
import { TripStatus } from '../types';
import { TRIP_STATUS_LABELS } from '../data/mockData';
import { TripCalendar } from '../components/TripCalendar';
import { useTrips } from '../hooks/useTrips';

const statusColors: Record<TripStatus, string> = {
  scheduled: '#1565C0',
  in_progress: '#00695C',
  completed: '#2E7D32',
  cancelled: '#C62828',
};

export const CalendarPage: React.FC = () => {
  const theme = useTheme();
  const { trips, drivers } = useTrips();
  const [selectedDriverId, setSelectedDriverId] = useState<string | undefined>(undefined);

  const filteredTrips = selectedDriverId
    ? trips.filter((t) => t.driverId === selectedDriverId)
    : trips;

  const todayEvents = filteredTrips.filter(
    (e) => moment.utc(e.scheduledStartTime).format('YYYY-MM-DD') === moment.utc().format('YYYY-MM-DD'),
  );
  const thisWeekEvents = filteredTrips.filter((e) => {
    const startOfWeek = moment.utc().startOf('week');
    const endOfWeek = moment.utc().endOf('week');
    return moment.utc(e.scheduledStartTime).isBetween(startOfWeek, endOfWeek, undefined, '[]');
  });

  const driverSummaries = useMemo(
    () =>
      drivers.map((driver) => {
        const driverTrips = trips.filter((t) => t.driverId === driver.id);
        return {
          id: driver.id,
          name: driver.name,
          total: driverTrips.length,
          active: driverTrips.filter((t) => t.status === 'in_progress').length,
          scheduled: driverTrips.filter((t) => t.status === 'scheduled').length,
        };
      }),
    [drivers, trips],
  );

  const stats = [
    { label: 'Trips Today', value: todayEvents.length, icon: <Schedule />, color: theme.palette.primary.main },
    { label: 'Trips This Week', value: thisWeekEvents.length, icon: <Event />, color: theme.palette.success.main },
    { label: 'Active Now', value: trips.filter((e) => e.status === 'in_progress').length, icon: <DirectionsCar />, color: theme.palette.warning.main },
    { label: 'Completed', value: trips.filter((e) => e.status === 'completed').length, icon: <CheckCircle />, color: theme.palette.success.main },
  ];

  return (
    <Box sx={{ flexGrow: 1, p: 3, overflow: 'auto' }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>
          Driver Schedule
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {trips.length} total trips • {todayEvents.length} today
        </Typography>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {stats.map((stat) => (
          <Grid key={stat.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card sx={{ border: '1px solid', borderColor: 'divider' }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: alpha(stat.color, theme.palette.mode === 'dark' ? 0.2 : 0.12),
                      color: stat.color,
                    }}
                  >
                    {stat.icon}
                  </Box>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
                      {stat.value}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {stat.label}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3} sx={{ minHeight: 700 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', border: '1px solid', borderColor: 'divider' }}>
            <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Chip
                  icon={<Person />}
                  label="All Drivers"
                  size="small"
                  clickable
                  color={selectedDriverId === undefined ? 'primary' : 'default'}
                  variant={selectedDriverId === undefined ? 'filled' : 'outlined'}
                  onClick={() => setSelectedDriverId(undefined)}
                />
                {drivers.map((driver) => (
                  <Chip
                    key={driver.id}
                    icon={<Person />}
                    label={driver.name}
                    size="small"
                    clickable
                    color={selectedDriverId === driver.id ? 'primary' : 'default'}
                    variant={selectedDriverId === driver.id ? 'filled' : 'outlined'}
                    onClick={() => setSelectedDriverId(driver.id)}
                  />
                ))}
              </Box>
              <TripCalendar trips={trips} driverId={selectedDriverId} />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ mb: 3, border: '1px solid', borderColor: 'divider' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>
                <Person sx={{ mr: 1, verticalAlign: 'middle' }} /> Driver Summary
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {driverSummaries.map((driver) => (
                  <Box
                    key={driver.id}
                    onClick={() => setSelectedDriverId(driver.id)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      px: 1.25,
                      py: 1,
                      borderRadius: 2,
                      cursor: 'pointer',
                      bgcolor: selectedDriverId === driver.id ? alpha(theme.palette.primary.main, 0.12) : 'action.hover',
                      border: '1px solid',
                      borderColor: selectedDriverId === driver.id ? 'primary.main' : 'transparent',
                      '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.1) },
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {driver.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {driver.active} active · {driver.scheduled} scheduled
                    </Typography>
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>

          <Card sx={{ border: '1px solid', borderColor: 'divider' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 1.5 }}>
                <Map sx={{ mr: 1, verticalAlign: 'middle' }} /> Trip Legend
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                {(Object.entries(TRIP_STATUS_LABELS) as [TripStatus, string][]).map(([key, label]) => (
                  <Box key={key} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Box sx={{ width: 12, height: 12, borderRadius: 1, backgroundColor: statusColors[key] }} />
                    <Typography variant="body2">{label}</Typography>
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
