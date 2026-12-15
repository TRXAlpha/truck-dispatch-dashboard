import React, { useState } from 'react';
import moment from 'moment';
import { Box, Card, CardContent, Typography, Grid, Chip, Avatar } from '@mui/material';
import { Schedule, DirectionsCar, Person, Map, CheckCircle, Event } from '@mui/icons-material';
import { Trip, TripStatus } from '../types';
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
  const { trips, drivers } = useTrips();
  const [selectedDriverId, setSelectedDriverId] = useState<string | undefined>(undefined);

  // Derive view data from live trips using useTrips context data
  // Filter by selected driver if a driver is selected, otherwise show all
  const filteredTrips = selectedDriverId ? trips.filter(t => t.driverId === selectedDriverId) : trips;

  const todayEvents = filteredTrips.filter(e => moment.utc(e.scheduledStartTime).format('YYYY-MM-DD') === moment.utc().format('YYYY-MM-DD'));
  const thisWeekEvents = filteredTrips.filter(e => {
    const startOfWeek = moment.utc().startOf('week');
    const endOfWeek = moment.utc().endOf('week');
    return moment.utc(e.scheduledStartTime).isBetween(startOfWeek, endOfWeek, undefined, '[]');
  });

  return (
    <Box sx={{ flexGrow: 1, p: 3, overflow: 'auto' }}>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary' }}>Driver Schedule</Typography>
          <Typography variant="body1" color="text.secondary">
            Weekly view • {trips.length} total trips • {todayEvents.length} today
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Chip icon={<Schedule />} label="Week" size="small" variant="outlined" />
          <Chip icon={<Event />} label="Month" size="small" variant="outlined" />
        </Box>
      </Box>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ width: 48, height: 48, borderRadius: 2, backgroundColor: '#E3F2FD', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Schedule style={{ color: '#1565C0', fontSize: 24 }} />
                </Box>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>{todayEvents.length}</Typography>
                  <Typography variant="caption" color="text.secondary" gutterBottom>Trips Today</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ width: 48, height: 48, borderRadius: 2, backgroundColor: '#E8F5E9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Event style={{ color: '#2E7D32', fontSize: 24 }} />
                </Box>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>{thisWeekEvents.length}</Typography>
                  <Typography variant="caption" color="text.secondary" gutterBottom>Trips This Week</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ width: 48, height: 48, borderRadius: 2, backgroundColor: '#FFF3E0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <DirectionsCar style={{ color: '#F57F17', fontSize: 24 }} />
                </Box>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>{trips.filter(e => e.status === 'in_progress').length}</Typography>
                  <Typography variant="caption" color="text.secondary" gutterBottom>Active Now</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ width: 48, height: 48, borderRadius: 2, backgroundColor: '#E8F5E9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckCircle style={{ color: '#2E7D32', fontSize: 24 }} />
                </Box>
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>{trips.filter(e => e.status === 'completed').length}</Typography>
                  <Typography variant="caption" color="text.secondary" gutterBottom>Completed</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3} sx={{ minHeight: 700 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ p: 2, flex: 1, display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Chip
                    icon={<Person />}
                    label="All Drivers"
                    size="small"
                    variant="outlined"
                    onClick={() => setSelectedDriverId(undefined)}
                    sx={{ color: selectedDriverId === undefined ? '#1565C0' : undefined }}
                  />
                  {drivers.map((driver) => (
                    <Chip
                      key={driver.id}
                      sx={{ color: selectedDriverId === driver.id ? '#1565C0' : undefined }}
                      icon={<Person />}
                      label={driver.name}
                      size="small"
                      variant="outlined"
                      onClick={() => setSelectedDriverId(driver.id)}
                    />
                  ))}
                </Box>
              </Box>
              <TripCalendar
                trips={trips}
                driverId={selectedDriverId}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ mb: 3 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                <Person sx={{ mr: 1, verticalAlign: 'middle' }} /> Driver Summary
              </Typography>
              <Box sx={{ p: 2, borderRadius: 1, backgroundColor: 'background.paper' }}>
                <Typography variant="body2" color="text.secondary">
                  Driver trips summary simplified
                </Typography>
              </Box>
            </CardContent>
          </Card>

          <Card>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                <Map sx={{ mr: 1, verticalAlign: 'middle' }} /> Trip Legend
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {(Object.entries(TRIP_STATUS_LABELS) as [string, string][]).map(([key, label]) => (
                  <Box key={key} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 12, height: 12, borderRadius: 2, backgroundColor: statusColors[key] }} />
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